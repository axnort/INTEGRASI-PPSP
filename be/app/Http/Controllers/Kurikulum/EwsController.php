<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Models\Kurikulum\DtNilai;
use App\Models\Siswa;
use App\Models\Kurikulum\RefTa;
use App\Models\Kurikulum\SiswaKelas;
use App\Services\EwsService;
use App\Services\RecommendationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class EwsController extends Controller
{
    public function __construct(
        protected EwsService $ewsService,
        protected RecommendationService $recommendationService
    ) {}

    public function me(Request $request)
    {
        $user = $request->user();

        if (!($user instanceof Siswa)) {
            return response()->json([
                'message'   => 'Akun login bukan siswa.',
                'available' => false,
            ], 403);
        }

        return response()->json($this->buildStudentSummary($user));
    }

    public function show(string $nisn)
    {
        $student = Siswa::where('NISN_SISWA', $nisn)->first();

        if (!$student) {
            return response()->json([
                'message'   => 'Data siswa tidak ditemukan.',
                'available' => false,
            ], 404);
        }

        return response()->json($this->buildStudentSummary($student));
    }

    public function kelas(int $kelasId)
    {
        $tahunAjaranAktif = RefTa::where('IS_CURRENT', 1)->first();

        $siswaKelas = SiswaKelas::with([
            'siswa',
            'kelas',
            'kelas.tingkat',
            'tahunAjaran',
        ])
            ->where('ID_KELAS', $kelasId)
            ->when($tahunAjaranAktif, fn($q) => $q->where('KODE_TA', $tahunAjaranAktif->KODE_TA))
            ->get();

        if ($siswaKelas->isEmpty()) {
            return response()->json([
                'message'      => 'Data kelas tidak ditemukan.',
                'kelas_id'     => $kelasId,
                'total_siswa'  => 0,
                'siswa'        => [],
            ], 404);
        }

        $result = $siswaKelas
            ->map(fn($item) => $this->buildStudentClassSummary($item))
            ->filter(fn($item) => $item['available'] ?? false)
            ->values();

        return response()->json([
            'kelas_id'       => $kelasId,
            'total_siswa'    => $result->count(),
            'siswa_berisiko' => $result->where('flag_ews', true)->count(),
            'siswa'          => $result->values(),
        ]);
    }

    public function health()
    {
        return response()->json([
            'ews_service' => $this->ewsService->isHealthy() ? 'up' : 'down',
        ]);
    }

    // ─────────────────────────────────────────────────────────────────────────

    protected function buildStudentSummary(Siswa $student): array
    {
        // ── FIX UTAMA ────────────────────────────────────────────────────────
        //
        // Bug sebelumnya: latest('ID_SISWA_KELAS') mengambil record terbaru,
        // tapi record terbaru belum tentu punya data nilai di dt_nilai.
        // Contoh: siswa naik kelas → ID_SISWA_KELAS baru dibuat, tapi
        // nilai belum diinput → query dt_nilai kosong → available: false.
        //
        // Fix: ambil semua ID_SISWA_KELAS milik siswa, lalu pilih yang
        // punya nilai di dt_nilai, prioritaskan yang paling baru (ID terbesar).
        // ─────────────────────────────────────────────────────────────────────

        $semuaKelas = SiswaKelas::with(['kelas', 'tahunAjaran'])
            ->where('ID_SISWA_TETAP', $student->ID_SISWA_TETAP)
            ->orderByDesc('ID_SISWA_KELAS')
            ->get();

        if ($semuaKelas->isEmpty()) {
            return [
                'nisn'      => $student->NISN_SISWA,
                'available' => false,
                'message'   => 'Tidak ada data kelas.',
            ];
        }

        // Cari ID_SISWA_KELAS mana saja yang punya setidaknya 1 nilai
        $idDenganNilai = DtNilai::whereIn('ID_SISWA_KELAS', $semuaKelas->pluck('ID_SISWA_KELAS'))
            ->distinct()
            ->pluck('ID_SISWA_KELAS')
            ->flip(); // flip → key untuk lookup O(1)

        // Pilih yang paling baru (ID terbesar) di antara yang punya nilai
        $siswaKelas = $semuaKelas->first(
            fn($sk) => $idDenganNilai->has($sk->ID_SISWA_KELAS)
        );

        // Fallback: belum ada nilai sama sekali → pakai record terbaru
        // agar pesan error tetap informatif
        $siswaKelas ??= $semuaKelas->first();

        Log::info('[EWS] siswa_kelas dipilih untuk prediksi', [
            'nisn'            => $student->NISN_SISWA,
            'id_dipilih'      => $siswaKelas->ID_SISWA_KELAS,
            'punya_nilai'     => $idDenganNilai->has($siswaKelas->ID_SISWA_KELAS),
            'semua_id'        => $semuaKelas->pluck('ID_SISWA_KELAS')->toArray(),
            'id_dengan_nilai' => $idDenganNilai->keys()->toArray(),
        ]);

        return $this->buildStudentClassSummary($siswaKelas, null, $student);
    }

    protected function buildStudentClassSummary(
        SiswaKelas $siswaKelas,
        ?string    $semesterLabel = null,
        ?Siswa    $student       = null
    ): array {
        $student ??= $siswaKelas->siswa;

        $records = $this->buildPredictionRecords($siswaKelas);

        Log::warning('[EWS FINAL PAYLOAD]', $records);

        $records = collect($records)
            ->filter(function ($r) {
                return isset(
                    $r['na_sumatif'],
                    $r['tes'],
                    $r['persentase_hadir'],
                    $r['jp'],
                    $r['tingkatan'],
                    $r['semester'],
                    $r['kategori'],
                    $r['tahun_ajaran']
                );
            })
            ->values()
            ->all();

        // 🔥 DEBUG setelah difilter
        Log::warning('[EWS FINAL PAYLOAD]', $records);

        if (empty($records)) {
            return [
                'nisn'      => $student?->NISN_SISWA,
                'available' => false,
                'message'   => 'Tidak ada data nilai.',
            ];
        }

        $results = $this->ewsService->predictBatch($records);

        Log::warning('[EWS] HASIL MODEL', [
            'has_results' => is_array($results),
            'count' => is_array($results) ? count($results) : 0,
        ]);

        if ($results === null) {
            return [
                'nisn'      => $student?->NISN_SISWA,
                'available' => false,
                'message'   => 'Layanan EWS tidak tersedia.',
            ];
        }

        $detail = collect($results)->map(function ($r, $i) use ($records) {
            $rec = $records[$i];

            return [
                'mapel'            => $rec['kategori']            ?? '-',
                'kode_mapel'       => $rec['kode_mapel']          ?? '-',
                'semester'         => $rec['semester']            ?? '-',
                'tingkatan'        => $rec['tingkatan']           ?? null,
                'status'           => $r['status']                ?? 'AMAN',
                'probabilitas'     => round((float) ($r['probabilitas']   ?? 0), 4),
                'threshold'        => $r['threshold']              ?? null,
                'nilai_akhir'      => $r['nilai_akhir']            ?? null,
                'kkm_override'     => $r['kkm_override']           ?? false,
                'tahun_ajaran'     => $rec['tahun_ajaran']         ?? null,
                'na_sumatif'       => round((float) ($r['na_sumatif'] ?? $rec['na_sumatif'] ?? 0), 2),
                'non_tes'          => round((float) ($r['non_tes'] ?? $rec['non_tes'] ?? 0), 2),
                'tes'              => round((float) ($r['tes'] ?? $rec['tes'] ?? 0), 2),
                'na_sas'           => round((float) ($r['na_sas'] ?? $rec['na_sas'] ?? 0), 2),
                'prediksi_nas_tes' => round((float) ($r['prediksi_nas_tes'] ?? $r['prediksi_uas'] ?? 0), 2),
                'nilai_harian'     => round((float) ($rec['na_sumatif'] ?? 0), 2),
                'tugas'            => round((float) ($rec['na_sumatif'] ?? 0), 2),
                'uts'              => round((float) ($rec['tes'] ?? 0), 2),
                'persentase_hadir' => round((float) ($rec['persentase_hadir']  ?? 0), 4),
                'jp'               => (int) ($rec['jp']            ?? 0),
                'tingkat'          => (int) ($rec['tingkat']       ?? 0),
            ];
        });

        $risiko = $detail->where('status', 'RISIKO');

        $recommendations = [];
        if ($risiko->isNotEmpty()) {
            $result = $this->recommendationService->generateRecommendationsWithFallback(
                $risiko->values()->toArray(),
                $student?->NAMA_SISWA_TETAP ?? 'Siswa',
                $student?->NISN_SISWA ?? 'N/A',
                (float) $detail->avg('nilai_harian'),
                (float) $detail->avg('uts'),
                (float) $detail->avg('persentase_hadir')
            );

            $recommendations = $result['recommendations'] ?? [];
        }

        return [
            'nisn'           => $student?->NISN_SISWA,
            'nama'           => $student?->NAMA_SISWA_TETAP,
            'kelas'          => optional($siswaKelas->kelas)->KODE_KELAS,
            'tahun_ajaran'   => optional($siswaKelas->tahunAjaran)->TA,
            'available'      => true,
            'flag_ews'       => $risiko->isNotEmpty(),
            'total_mapel'    => $detail->count(),
            'risiko'         => $risiko->count(),
            'message'        => $risiko->isNotEmpty()
                ? "Anda memiliki {$risiko->count()} mapel dengan risiko kelulusan tinggi. Ikuti rekomendasi belajar personal di bawah ini."
                : null,
            'risiko_detail'  => $risiko->values(),
            'recommendations' => $recommendations,
            'semua_detail'   => $detail->values(),
            'semester_label' => $detail->pluck('tahun_ajaran')->filter()->unique()->implode(', '),
        ];
    }

    protected function buildPredictionRecords(SiswaKelas $siswaKelas): array
    {
        $idSiswaTetap = $siswaKelas->ID_SISWA_TETAP ?: optional($siswaKelas->siswa)->ID_SISWA_TETAP;
        $siswaKelasIds = SiswaKelas::where('ID_SISWA_TETAP', $idSiswaTetap)
            ->pluck('ID_SISWA_KELAS');

        if ($siswaKelasIds->isEmpty()) {
            return [];
        }

        $nilai = DtNilai::with([
            'mapel:KODE_MAPEL,NAMA_MAPEL,JP,ID_TINGKAT,KODE_TA',
            'mapel.tahunAjaran:KODE_TA,TA,SEMESTER',
            'siswaKelas:ID_SISWA_KELAS,ID_SISWA_TETAP,KODE_TA',
            'siswaKelas.tahunAjaran:KODE_TA,TA,SEMESTER',
        ])
            ->whereIn('ID_SISWA_KELAS', $siswaKelasIds)
            ->get();

        if ($nilai->isEmpty()) {
            return [];
        }

        $attendancePerMapel = \App\Models\Kurikulum\PresensiSiswa::with([
            'jadwal:ID_TR_JADWAL,KODE_MAPEL',
        ])
            ->whereIn('ID_SISWA_KELAS', $siswaKelasIds)
            ->get()
            ->filter(fn($item) => !empty($item->jadwal?->KODE_MAPEL))
            ->groupBy(fn($item) => $item->jadwal->KODE_MAPEL)
            ->map(function ($items) {
                $hadir = $items->filter(function ($item) {
                    return in_array($item->STATUS_PRESENSI_SISWA, ['H', 'Hadir'], true);
                })->count();

                $counted = $items->filter(function ($item) {
                    return !in_array($item->STATUS_PRESENSI_SISWA, ['S', 'Sakit'], true);
                })->count();

                return (object) [
                    'hadir' => $hadir,
                    'counted' => $counted,
                    'total' => $items->count(),
                ];
            });

        return $nilai
            ->groupBy('KODE_MAPEL')
            ->map(function ($items, $kodeMapel) use ($siswaKelas, $attendancePerMapel) {
                $mapel = $items->first()?->mapel;
                $tahunAjaran = optional($mapel?->tahunAjaran)->TA
                    ?? optional($items->first()?->siswaKelas?->tahunAjaran)->TA
                    ?? optional($siswaKelas->tahunAjaran)->TA
                    ?? '2024/2025';

                $semesterRaw = (string) (optional($mapel?->tahunAjaran)->SEMESTER ?? '');
                $semester = stripos($semesterRaw, 'genap') !== false || $semesterRaw === '2'
                    ? 'Genap'
                    : 'Ganjil';

                $tingkatan = max(1, (int) ($mapel?->ID_TINGKAT ?? 1));
                $att = $attendancePerMapel->get($kodeMapel);
                $counted = (int) ($att->counted ?? 0);
                $hadir = (int) ($att->hadir ?? 0);
                $persenHadir = $counted > 0
                    ? round($hadir / $counted, 4)
                    : 1.0;

                $normalizeJenisNilai = static function ($value): string {
                    return strtoupper(str_replace(' ', '_', trim((string) $value)));
                };

                $avgByExactNames = static function ($rows, array $names) use ($normalizeJenisNilai): ?float {
                    $aliases = collect($names)->map(fn ($name) => $normalizeJenisNilai($name))->all();
                    $filtered = $rows->filter(function ($item) use ($aliases, $normalizeJenisNilai) {
                        return in_array($normalizeJenisNilai($item->JENIS_NILAI ?? ''), $aliases, true);
                    })->pluck('NILAI_KOMPONEN')->map(fn($value) => (float) $value)->values();

                    return $filtered->isNotEmpty()
                        ? round($filtered->avg(), 2)
                        : null;
                };

                $tpNames = array_map(fn ($i) => "TP{$i}", range(1, 10));
                $tpAverage = $avgByExactNames($items, $tpNames);
                $naSumatif = $avgByExactNames($items, ['NA_SUMATIF', 'NA SUMATIF']) ?? $tpAverage;
                $nonTes = $avgByExactNames($items, ['NON_TES', 'NON TES']);
                $tes = $avgByExactNames($items, ['TES']);
                $naSas = $avgByExactNames($items, ['NA_SAS', 'NA SAS']);
                $nilaiAkhirAwal = collect([$naSumatif, $nonTes, $tes, $naSas])
                    ->filter(fn($value) => $value !== null);
                $nilaiAkhirAwal = $nilaiAkhirAwal->isNotEmpty()
                    ? round($nilaiAkhirAwal->avg(), 2)
                    : 0.0;

                Log::warning("[EWS DEBUG {$kodeMapel}]", [
                    'na_sumatif' => $naSumatif ?? 0,
                    'non_tes' => $nonTes ?? 0,
                    'tes' => $tes ?? 0,
                    'na_sas' => $naSas ?? 0,
                    'nilai_akhir_awal' => $nilaiAkhirAwal,
                    'persen_hadir' => $persenHadir,
                    'should_risiko' => ($nilaiAkhirAwal < 75 || $persenHadir < 0.75),
                ]);

                return [
                    'nisn'             => (string) optional($siswaKelas->siswa)->NISN_SISWA,
                    'kode_mapel'       => (string) $kodeMapel,
                    'kategori'         => (string) ($mapel?->NAMA_MAPEL ?? $kodeMapel),
                    'na_sumatif'       => (float) max(0, $naSumatif ?? 0),
                    'non_tes'          => (float) max(0, $nonTes ?? 0),
                    'tes'              => (float) max(0, $tes ?? 0),
                    'na_sas'           => (float) max(0, $naSas ?? 0),
                    'nilai_harian'     => (float) max(0, $naSumatif ?? 0),
                    'tugas'            => (float) max(0, $naSumatif ?? 0),
                    'uts'              => (float) max(0, $tes ?? 0),
                    'persentase_hadir' => (float) max(0, min(1, $persenHadir)),
                    'jp'               => (int) max(1, $mapel?->JP ?? 1),
                    'tingkat'          => (int) $tingkatan,
                    'tingkatan'        => (int) $tingkatan,
                    'semester'         => in_array($semester, ['Ganjil', 'Genap'], true)
                        ? $semester
                        : 'Ganjil',
                    'tahun_ajaran'     => (string) ($tahunAjaran ?? '2024/2025'),
                ];
            })
            ->values()
            ->all();
    }
}
