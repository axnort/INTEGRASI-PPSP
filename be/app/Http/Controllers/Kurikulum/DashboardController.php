<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Models\Kurikulum\DtNilai;
use App\Models\Kurikulum\GuruMapel;
use App\Models\Karyawan;
use App\Models\Kurikulum\MstArahTujuanPembelajaran;
use App\Models\Kurikulum\MstKelas;
use App\Models\Kurikulum\MstKurikulum;
use App\Models\Kurikulum\MstMapel;
use App\Models\Kurikulum\MitraPkl;
use App\Models\Kurikulum\Siswa;
use App\Models\Kurikulum\PklSiswa;
use App\Models\Kurikulum\RefTa;
use App\Models\Kurikulum\SiswaKelas;
use App\Models\Kurikulum\TrRapor;
use App\Models\Kurikulum\TrLessonPlan;
use App\Models\Kurikulum\TrJabatan;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class DashboardController extends Controller
{
    private function getTahunAjaranAktif(): ?RefTa
    {
        return RefTa::where('IS_CURRENT', 1)->first()
            ?? RefTa::orderByDesc('KODE_TA')->first();
    }

    private function normalizeSemesterLabel(?string $value): ?string
    {
        $normalized = strtolower(trim((string) $value));

        return match ($normalized) {
            '1', 'ganjil' => 'Ganjil',
            '2', 'genap' => 'Genap',
            default => $normalized !== '' ? ucfirst($normalized) : null,
        };
    }

    private function normalizeSemesterNumber(?string $value): int
    {
        return strtolower(trim((string) $value)) === 'genap' || (string) $value === '2' ? 2 : 1;
    }

    private function formatTahunAjaranResponse(?RefTa $tahunAjaran): ?array
    {
        if (!$tahunAjaran) {
            return null;
        }

        $semesterLabel = $this->normalizeSemesterLabel($tahunAjaran->SEMESTER);

        return [
            'KODE_TA' => $tahunAjaran->KODE_TA,
            'TA' => $tahunAjaran->TA,
            'SEMESTER' => $semesterLabel,
            'SEMESTER_ANGKA' => $this->normalizeSemesterNumber($semesterLabel),
        ];
    }

    private function resolveTahunAjaranFilter(Request $request, ?RefTa $fallback = null): array
    {
        $requestedKodeTa = $request->query('KODE_TA') ?: $request->query('TA');
        $requestedSemester = $this->normalizeSemesterLabel($request->query('SEMESTER'));
        $tahunAjaranAktif = $fallback ?? $this->getTahunAjaranAktif();
        $tahunAjaranFilter = $requestedKodeTa
            ? RefTa::where('KODE_TA', $requestedKodeTa)->first()
            : $tahunAjaranAktif;

        if (!$tahunAjaranFilter) {
            return [
                'requested_kode_ta' => $requestedKodeTa,
                'requested_semester' => $requestedSemester,
                'tahun_ajaran_aktif' => $tahunAjaranAktif,
                'tahun_ajaran_filter' => null,
                'semester_label' => $requestedSemester,
                'semester_number' => 1,
                'kode_ta_filter' => null,
            ];
        }

        $semesterLabel = $requestedSemester ?: $this->normalizeSemesterLabel($tahunAjaranFilter->SEMESTER);

        return [
            'requested_kode_ta' => $requestedKodeTa,
            'requested_semester' => $requestedSemester,
            'tahun_ajaran_aktif' => $tahunAjaranAktif,
            'tahun_ajaran_filter' => $tahunAjaranFilter,
            'semester_label' => $semesterLabel,
            'semester_number' => $this->normalizeSemesterNumber($semesterLabel),
            'kode_ta_filter' => $tahunAjaranFilter->KODE_TA,
        ];
    }

    private function buildNilaiSemesterData(
        SiswaKelas $siswaKelas,
        ?string $requestedKodeTa = null,
        ?string $requestedSemester = null
    ): array
    {
        $targetSemester = $this->normalizeSemesterLabel($requestedSemester);
        $idSiswaTetap = $siswaKelas->ID_SISWA_TETAP ?: optional($siswaKelas->siswa)->ID_SISWA_TETAP;
        $allSiswaKelasIds = SiswaKelas::where('ID_SISWA_TETAP', $idSiswaTetap)
            ->pluck('ID_SISWA_KELAS');

        $nilaiBaseQuery = DB::table('dt_nilai as n')
            ->join('mst_mapel as m', 'n.KODE_MAPEL', '=', 'm.KODE_MAPEL')
            ->leftJoin('ref_ta as ta', 'm.KODE_TA', '=', 'ta.KODE_TA')
            ->whereIn('n.ID_SISWA_KELAS', $allSiswaKelasIds)
            ->where(function ($query) {
                $query->whereNull('m.IS_DELETE')
                    ->orWhere('m.IS_DELETE', 0);
            })
            ->when($requestedKodeTa, function ($query) use ($requestedKodeTa) {
                if (is_numeric($requestedKodeTa)) {
                    $query->where('ta.KODE_TA', (int) $requestedKodeTa);
                } else {
                    $query->where('ta.TA', $requestedKodeTa);
                }
            })
            ->when($targetSemester, function ($query) use ($targetSemester) {
                $query->where('ta.SEMESTER', $targetSemester);
            });

        $nilaiPerMapel = (clone $nilaiBaseQuery)
            ->select(
                'm.KODE_MAPEL',
                'm.NAMA_MAPEL',
                'm.ID_TINGKAT',
                'm.ID_PROG_KEAHLIAN',
                'm.ID_KONSENTRASI_KEAHLIAN',
                'ta.KODE_TA',
                'ta.TA',
                'ta.SEMESTER',
                DB::raw('ROUND(AVG(n.NILAI_KOMPONEN), 2) as rata_rata_mapel'),
            )
            ->groupBy(
                'm.KODE_MAPEL',
                'm.NAMA_MAPEL',
                'm.ID_TINGKAT',
                'm.ID_PROG_KEAHLIAN',
                'm.ID_KONSENTRASI_KEAHLIAN',
                'ta.KODE_TA',
                'ta.TA',
                'ta.SEMESTER',
            )
            ->get();

        $nilaiKomponen = (clone $nilaiBaseQuery)
            ->select(
                'm.KODE_MAPEL',
                'n.JENIS_NILAI',
                DB::raw('ROUND(AVG(n.NILAI_KOMPONEN), 2) as nilai'),
            )
            ->groupBy('m.KODE_MAPEL', 'n.JENIS_NILAI')
            ->get()
            ->groupBy('KODE_MAPEL');

        $trenNilaiGlobal = DB::table('dt_nilai as n')
            ->join('mst_mapel as m', 'n.KODE_MAPEL', '=', 'm.KODE_MAPEL')
            ->leftJoin('ref_ta as ta', 'm.KODE_TA', '=', 'ta.KODE_TA')
            ->whereIn('n.ID_SISWA_KELAS', $allSiswaKelasIds)
            ->select(
                'n.KODE_MAPEL',
                'm.NAMA_MAPEL',
                'ta.KODE_TA',
                'ta.TA',
                'ta.SEMESTER',
                DB::raw('ROUND(AVG(n.NILAI_KOMPONEN), 2) as rata_rata_semester'),
            )
            ->groupBy('n.KODE_MAPEL', 'm.NAMA_MAPEL', 'ta.KODE_TA', 'ta.TA', 'ta.SEMESTER')
            ->get()
            ->groupBy(fn ($item) => strtolower(trim((string) ($item->NAMA_MAPEL ?: $item->KODE_MAPEL))));

        $detailPerMapel = $nilaiPerMapel
            ->map(function ($mapel) use ($nilaiKomponen, $trenNilaiGlobal) {
                $komponen = $nilaiKomponen->get($mapel->KODE_MAPEL, collect())->map(fn ($k) => [
                    'jenis' => $k->JENIS_NILAI,
                    'nilai' => (float) $k->nilai
                ])->values();

                $trendKey = strtolower(trim((string) ($mapel->NAMA_MAPEL ?: $mapel->KODE_MAPEL)));
                $tren = $trenNilaiGlobal->get($trendKey, collect())->map(fn ($t) => [
                    'kode_mapel' => $t->KODE_MAPEL,
                    'kode_ta' => $t->KODE_TA,
                    'ta' => $t->TA,
                    'semester' => $t->SEMESTER,
                    'label' => trim((string) ($t->TA ? "{$t->TA} " : '') . ($t->SEMESTER ?: '')),
                    'nilai' => (float) $t->rata_rata_semester
                ])->sortBy(function ($t) {
                    return sprintf(
                        '%010d-%s',
                        (int) ($t['kode_ta'] ?? 0),
                        (string) ($t['semester'] ?? '')
                    );
                })->values();

                return [
                    'KODE_MAPEL' => $mapel->KODE_MAPEL,
                    'NAMA_MAPEL' => $mapel->NAMA_MAPEL ?? $mapel->KODE_MAPEL,
                    'ID_TINGKAT' => $mapel->ID_TINGKAT,
                    'ID_PROG_KEAHLIAN' => $mapel->ID_PROG_KEAHLIAN,
                    'ID_KONSENTRASI_KEAHLIAN' => $mapel->ID_KONSENTRASI_KEAHLIAN,
                    'KODE_TA' => $mapel->KODE_TA,
                    'TA' => $mapel->TA,
                    'SEMESTER' => $mapel->SEMESTER,
                    'RATA_RATA_MAPEL' => (float) $mapel->rata_rata_mapel,
                    'KOMPONEN_NILAI' => $komponen,
                    'TREN_NILAI' => $tren,
                ];
            })
            ->values();

        $nilaiPerSemester = $detailPerMapel
            ->groupBy(function ($item) {
                return $item['KODE_TA'] ?: $item['SEMESTER'] ?: 'Tidak Ada Semester';
            })
            ->map(function ($items, $groupKey) {
                $detailMapel = $items->values()->all();
                $nilaiMapel = collect($detailMapel)
                    ->pluck('RATA_RATA_MAPEL')
                    ->filter(fn($nilai) => $nilai !== null);

                $rataRataSemester = $nilaiMapel->count() > 0
                    ? round($nilaiMapel->avg(), 2)
                    : 0;

                $first = $items->first();
                $kodeTa = $first['KODE_TA'] ?? null;
                $ta = $first['TA'] ?? null;
                $semester = $first['SEMESTER'] ?? null;

                return [
                    'KODE_TA' => $kodeTa,
                    'TA' => $ta,
                    'SEMESTER' => $semester,
                    'label' => trim((string) ($ta ? "{$ta} " : '') . ($semester ?: $groupKey)),
                    'semester' => $semester ?: (string) $groupKey,
                    'nilai' => $rataRataSemester,
                    'detail_mapel' => $detailMapel,
                ];
            })
            ->sortBy(function ($item) {
                return sprintf(
                    '%010d-%s',
                    (int) ($item['KODE_TA'] ?? 0),
                    (string) ($item['SEMESTER'] ?? '')
                );
            })
            ->values()
            ->all();

        return [
            'per_mapel' => $detailPerMapel,
            'per_semester' => $nilaiPerSemester,
        ];
    }

    /**
     * Dashboard Waka Kurikulum.
     */
    public function wakaKurikulum(Request $request)
    {
        $filterContext = $this->resolveTahunAjaranFilter($request);
        $defaultTahunAjaran = $filterContext['tahun_ajaran_aktif'];
        $tahunAjaranFilter = $filterContext['tahun_ajaran_filter'];
        $kodeTaAktif = $filterContext['kode_ta_filter'];
        $semesterLabel = $filterContext['semester_label'];

        if (!$tahunAjaranFilter) {
            return response()->json([
                'message' => 'Tahun ajaran tidak ditemukan',
                'data' => [
                    'summary' => [
                        'total_siswa' => 0,
                        'total_guru' => 0,
                        'total_kelas' => 0,
                        'total_mapel' => 0,
                        'guru_belum_plotting' => 0,
                    ],
                    'charts' => [
                        'distribusi_siswa_per_kelas' => [],
                        'beban_mengajar_guru' => [],
                        'kelengkapan_administrasi_guru' => [],
                        'tren_jumlah_siswa' => [],
                    ],
                    'tahun_ajaran_aktif' => $this->formatTahunAjaranResponse($defaultTahunAjaran),
                    'tahun_ajaran_filter' => null,
                ],
            ], 200);
        }

        $today = now()->toDateString();
        $hasMapelKodeTaColumn = Schema::hasColumn('mst_mapel', 'KODE_TA');

        $kelasData = MstKelas::where('IS_DELETE', 0)
            ->withCount([
                'siswaKelas as total_siswa' => function ($query) use ($kodeTaAktif) {
                    $query->where('KODE_TA', $kodeTaAktif);
                },
            ])
            ->get(['ID_KELAS', 'KODE_KELAS', 'KUOTA_KELAS', 'NIP_KARYAWAN']);

        $kelasAktifData = $kelasData->filter(fn($kelas) => (int) $kelas->total_siswa > 0)->values();
        // Siswa aktif dihitung dari siswa yang terdaftar di kelas (siswa_kelas) pada TA aktif
        $totalSiswaAktif = DB::table('siswa_kelas as sk')
            ->join('mst_siswa as s', 'sk.ID_SISWA_TETAP', '=', 's.ID_SISWA_TETAP')
            ->where('sk.KODE_TA', $kodeTaAktif)
            ->where(function ($query) {
                $query->whereNull('s.IS_DELETE')->orWhere('s.IS_DELETE', 0);
            })
            ->distinct('sk.ID_SISWA_TETAP')
            ->count('sk.ID_SISWA_TETAP');
        $totalGuruAktifSemua = Karyawan::query()
            ->where(function ($query) {
                $query->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
            })
            ->count();
        $totalMapelQuery = MstMapel::query()
            ->where(function ($query) {
                $query->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
            });
        if ($hasMapelKodeTaColumn) {
            $totalMapelQuery->where('KODE_TA', $kodeTaAktif);
        }
        $totalMapel = $totalMapelQuery->count();
        $guruRoleNips = TrJabatan::query()
            ->where('ID_JABATAN', 4)
            ->where('TGL_MULAI_JABATAN', '<=', $today)
            ->where(function ($query) use ($today) {
                $query->whereNull('TGL_SELESAI_JABATAN')
                    ->orWhere('TGL_SELESAI_JABATAN', '>=', $today);
            })
            ->distinct()
            ->pluck('NIP_KARYAWAN');

        $totalGuruAktif = $guruRoleNips->count();
        // Ambil data guru_mapel dengan filter TA yang dipilih.
        $guruMapelData = GuruMapel::with([
            'karyawan:NIP_KARYAWAN,NAMA_KARYAWAN,NAMA_LENGKAP_GELAR',
        ])
            ->select('NIP_KARYAWAN', 'KODE_MAPEL')
            // Dashboard Waka menampilkan seluruh distribusi guru_mapel,
            // bukan hanya guru yang sedang memegang jabatan aktif tertentu.
            ->when(
                $hasMapelKodeTaColumn,
                fn($q) => $q->whereHas('mapel', fn($m) => $m->where('KODE_TA', $kodeTaAktif))
            )
            ->get();

        $bebanGuruMap = [];
        foreach ($guruMapelData as $guruMapel) {
            $nip = $guruMapel->NIP_KARYAWAN;
            if (!isset($bebanGuruMap[$nip])) {
                $namaGuru = optional($guruMapel->karyawan)->NAMA_KARYAWAN
                    ?? optional($guruMapel->karyawan)->NAMA_LENGKAP_GELAR
                    ?? $nip;
                $bebanGuruMap[$nip] = [
                    'label' => $namaGuru,
                    'mapel' => [],
                ];
            }

            $bebanGuruMap[$nip]['mapel'][] = $guruMapel->KODE_MAPEL;
        }

        foreach ($bebanGuruMap as $nip => $item) {
            $bebanGuruMap[$nip]['value'] = count(array_unique($item['mapel']));
            unset($bebanGuruMap[$nip]['mapel']);
        }

        $bebanGuruList = array_values($bebanGuruMap);
        usort($bebanGuruList, fn($a, $b) => $b['value'] - $a['value']);
        $topBebanGuru = array_slice($bebanGuruList, 0, 10);
        $guruSudahPlotting = count($bebanGuruMap);
        $guruBelumPlotting = max($totalGuruAktif - $guruSudahPlotting, 0);


        // Hitung guru yang sudah membuat ATP — filter TA
        $guruSudahATP = DB::table('mst_arah_tujuan_pembelajaran as atp')
            ->join('guru_mapel as gm', 'atp.ID_GURU_MAPEL', '=', 'gm.ID_GURU_MAPEL')
            ->when(
                $guruRoleNips->isNotEmpty(),
                fn($q) => $q->whereIn('gm.NIP_KARYAWAN', $guruRoleNips)
            )
            ->where(function ($q) {
                $q->whereNull('atp.IS_DELETE')->orWhere('atp.IS_DELETE', 0);
            })
            ->when(
                $hasMapelKodeTaColumn,
                fn($q) => $q->join('mst_mapel as mm_atp', 'gm.KODE_MAPEL', '=', 'mm_atp.KODE_MAPEL')
                    ->where('mm_atp.KODE_TA', $kodeTaAktif)
            )
            ->distinct('gm.NIP_KARYAWAN')
            ->count('gm.NIP_KARYAWAN');

        // Hitung guru yang sudah membuat Lesson Plan — filter TA
        $guruSudahLessonPlan = DB::table('tr_lesson_plan as lp')
            ->join('mst_arah_tujuan_pembelajaran as atp', 'lp.ID_ATP', '=', 'atp.ID_ATP')
            ->join('guru_mapel as gm', 'atp.ID_GURU_MAPEL', '=', 'gm.ID_GURU_MAPEL')
            ->when(
                $guruRoleNips->isNotEmpty(),
                fn($q) => $q->whereIn('gm.NIP_KARYAWAN', $guruRoleNips)
            )
            ->when(
                $hasMapelKodeTaColumn,
                fn($q) => $q->join('mst_mapel as mm_lp', 'gm.KODE_MAPEL', '=', 'mm_lp.KODE_MAPEL')
                    ->where('mm_lp.KODE_TA', $kodeTaAktif)
            )
            ->distinct('gm.NIP_KARYAWAN')
            ->count('gm.NIP_KARYAWAN');



        $distribusiSiswaPerKelas = $kelasAktifData
            ->sortByDesc('total_siswa')
            ->map(fn($kelas) => [
                'label' => $kelas->KODE_KELAS ?? "Kelas #{$kelas->ID_KELAS}",
                'value' => (int) $kelas->total_siswa,
            ])
            ->values()
            ->take(10)
            ->all();

        return response()->json([
            'message' => 'Dashboard Waka Kurikulum',
            'data' => [
                'summary' => [
                    'total_siswa' => (int) $totalSiswaAktif,
                    'total_siswa_aktif' => (int) $totalSiswaAktif,
                    'total_guru' => (int) $totalGuruAktif,
                    'total_guru_aktif' => (int) $totalGuruAktif,
                    'total_kelas' => (int) $kelasAktifData->count(),
                    'total_mapel' => (int) $totalMapel,
                    'guru_belum_plotting' => (int) $guruBelumPlotting,
                ],
                'charts' => [
                    'distribusi_siswa_per_kelas' => $distribusiSiswaPerKelas,
                    'beban_mengajar_guru' => $topBebanGuru,
                    'kelengkapan_administrasi_guru' => [
                        ['label' => 'Sudah Plotting Mapel', 'value' => (int) $guruSudahPlotting],
                        ['label' => 'Sudah Buat ATP', 'value' => (int) $guruSudahATP],
                        ['label' => 'Sudah Buat Lesson Plan', 'value' => (int) $guruSudahLessonPlan],
                    ],
                    'tren_jumlah_siswa' => [],
                ],
                'tahun_ajaran_aktif' => $this->formatTahunAjaranResponse($defaultTahunAjaran),
                'tahun_ajaran_filter' => $this->formatTahunAjaranResponse($tahunAjaranFilter),
            ],
        ]);
    }

    /**
     * Dashboard Wali Kelas.
     */
    public function waliKelas(Request $request)
    {
        $user = Auth::user();

        if (!($user instanceof Karyawan)) {
            return response()->json([
                'message' => 'Akun login bukan karyawan.',
                'data'    => [],
                'kelas'   => null,
            ], 200);
        }

        // Ambil kelas wali yang dipegang guru ini
        $kelas = MstKelas::where('NIP_KARYAWAN', $user->NIP_KARYAWAN)
            ->where('IS_DELETE', 0)
            ->first(['ID_KELAS', 'KODE_KELAS']);
        if (!$kelas) {
            return response()->json([
                'message' => 'Kelas wali belum dipetakan untuk akun ini.',
                'data'    => [],
                'kelas'   => null,
            ], 200);
        }

        $tahunAjaranAktif = RefTa::where('IS_CURRENT', 1)->first();
        if (!$tahunAjaranAktif) {
            return response()->json([
                'message' => 'Tahun ajaran aktif tidak ditemukan.',
                'data'    => [],
                'kelas'   => ['ID_KELAS' => $kelas->ID_KELAS, 'KODE_KELAS' => $kelas->KODE_KELAS, 'KODE_TA' => null],
            ], 200);
        }

        $filterContext = $this->resolveTahunAjaranFilter($request, $tahunAjaranAktif);
        $tahunAjaranFilter = $filterContext['tahun_ajaran_filter'] ?: $tahunAjaranAktif;
        $kodeTa = $filterContext['kode_ta_filter'] ?: $tahunAjaranAktif->KODE_TA;
        $semesterLabel = $filterContext['semester_label'] ?: $this->normalizeSemesterLabel($tahunAjaranFilter->SEMESTER);
        $semester = $semesterLabel === 'Genap' ? 2 : 1;

        // Ambil semua siswa di kelas ini pada TA yang dipilih
        $siswaKelas = SiswaKelas::with(['siswa:ID_SISWA_TETAP,NAMA_SISWA_TETAP,NISN_SISWA,GENDER_SISWA'])
            ->where('ID_KELAS', $kelas->ID_KELAS)
            ->where('KODE_TA', $kodeTa)
            ->orderBy('ID_SISWA_KELAS')
            ->get();

        if ($siswaKelas->isEmpty()) {
            return response()->json([
                'message' => 'Belum ada siswa di kelas ini pada tahun ajaran yang dipilih.',
                'data'    => [],
                'kelas'   => [
                    'ID_KELAS'  => $kelas->ID_KELAS,
                    'KODE_KELAS' => $kelas->KODE_KELAS,
                    'KODE_TA'   => $kodeTa,
                ],
            ], 200);
        }

        $idSiswaKelasArr = $siswaKelas->pluck('ID_SISWA_KELAS')->toArray();

        // Ambil nilai per siswa per mapel untuk semester yang dipilih lalu rata-ratakan di PHP.
        // Semester mapel diambil dari relasi tahun ajaran agar tidak bergantung pada kolom khusus
        // yang bisa berbeda antar skema database.
        $semesterLabels = $semester === 2
            ? [2, '2', 'Genap']
            : [1, '1', 'Ganjil'];

        $nilaiData = DtNilai::with([
            'mapel:KODE_MAPEL,NAMA_MAPEL,KODE_TA',
            'mapel.tahunAjaran:KODE_TA,TA,SEMESTER',
        ])
            ->whereIn('ID_SISWA_KELAS', $idSiswaKelasArr)
            ->whereHas('mapel', function ($q) use ($kodeTa) {
                $q->where('KODE_TA', $kodeTa);
            })
            ->whereHas('mapel.tahunAjaran', fn($q) => $q->whereIn('SEMESTER', $semesterLabels))
            ->get()
            ->groupBy(function ($item) {
                return $item->ID_SISWA_KELAS . '|' . $item->KODE_MAPEL;
            })
            ->map(function ($items) {
                $first = $items->first();

                return (object) [
                    'ID_SISWA_KELAS' => $first->ID_SISWA_KELAS,
                    'KODE_MAPEL' => $first->KODE_MAPEL,
                    'rata_rata_mapel' => round((float) $items->avg('NILAI_KOMPONEN'), 2),
                    'mapel' => $first->mapel,
                ];
            })
            ->values();

        // Build map: ID_SISWA_KELAS -> [mapel_data]
        $nilaiGrouped = $nilaiData->groupBy('ID_SISWA_KELAS');

        // Susun response data siswa
        $dataSiswa = $siswaKelas->map(function ($sk) use ($nilaiGrouped) {
            $nilaiSiswa = $nilaiGrouped->get($sk->ID_SISWA_KELAS, collect());

            $detailMapel = $nilaiSiswa->map(fn($n) => [
                'KODE_MAPEL'      => $n->KODE_MAPEL,
                'NAMA_MAPEL'      => optional($n->mapel)->NAMA_MAPEL ?? $n->KODE_MAPEL,
                'RATA_RATA_MAPEL' => (float) $n->rata_rata_mapel,
            ])->values()->all();

            $rataRataSemester = count($detailMapel) > 0
                ? round(array_sum(array_column($detailMapel, 'RATA_RATA_MAPEL')) / count($detailMapel), 2)
                : null;

            return [
                'ID_SISWA_KELAS'   => $sk->ID_SISWA_KELAS,
                'ID_SISWA_TETAP'   => $sk->ID_SISWA_TETAP,
                'NAMA_SISWA'       => optional($sk->siswa)->NAMA_SISWA_TETAP ?? '-',
                'NISN'             => optional($sk->siswa)->NISN_SISWA ?? '-',
                'GENDER'           => optional($sk->siswa)->GENDER_SISWA ?? '-',
                'rata_rata_semester' => $rataRataSemester,
                'detail_mapel'     => $detailMapel,
            ];
        })->values()->all();

        return response()->json([
            'message'  => 'Dashboard Wali Kelas',
            'semester' => $semester,
            'kelas'    => [
                'ID_KELAS'   => $kelas->ID_KELAS,
                'KODE_KELAS' => $kelas->KODE_KELAS,
                'KODE_TA'    => $kodeTa,
            ],
            'tahun_ajaran_aktif' => $this->formatTahunAjaranResponse($tahunAjaranAktif),
            'tahun_ajaran_filter' => $this->formatTahunAjaranResponse($tahunAjaranFilter),
            'data' => $dataSiswa,
        ]);
    }

    /**
     * Dashboard Siswa.
     */

    // public function siswa(Request $request)
    // {
    //     $user = Auth::user();
    //     if (!($user instanceof Siswa)) {
    //         return response()->json([
    //             'message' => 'Akun login bukan siswa.',
    //             'data'    => [],
    //         ], 200);
    //     }

    //     // Debug: log siswa yang login
    //     Log::info("Dashboard Siswa - User ID:", [
    //         'ID_SISWA_TETAP' => $user->ID_SISWA_TETAP,
    //         'NISN' => $user->NISN_SISWA ?? null,
    //         'NAMA' => $user->NAMA_SISWA_TETAP ?? null,
    //     ]);

    //     // Ambil seluruh riwayat siswa_kelas agar dashboard bisa menyusun tren semester lintas TA.
    //     $riwayatSiswaKelas = SiswaKelas::with([
    //         'kelas.tingkat:ID_TINGKAT,NAMA_TINGKATAN',
    //         'tahunAjaran:KODE_TA,TA,SEMESTER',
    //     ])
    //         ->where('ID_SISWA_TETAP', $user->ID_SISWA_TETAP)
    //         ->get();

    //     Log::info("Riwayat Siswa Kelas:", [
    //         'count' => $riwayatSiswaKelas->count(),
    //         'data' => $riwayatSiswaKelas->map(fn($r) => [
    //             'ID_SISWA_KELAS' => $r->ID_SISWA_KELAS,
    //             'KODE_TA' => $r->KODE_TA,
    //             'ID_KELAS' => $r->ID_KELAS,
    //         ])->all(),
    //     ]);

    //     if ($riwayatSiswaKelas->isEmpty()) {
    //         return response()->json([
    //             'message' => 'Siswa belum ditempatkan di kelas.',
    //             'data'    => [],
    //         ], 200);
    //     }

    //     // Ambil semua nilai rapor dari seluruh histori siswa.
    //     $rapor = TrRapor::with([
    //         'mapel:KODE_MAPEL,NAMA_MAPEL,KODE_TA,ID_TINGKAT',
    //         'mapel.tahunAjaran:KODE_TA,TA,SEMESTER',
    //         'siswaKelas:ID_SISWA_KELAS,ID_KELAS,KODE_TA',
    //         'siswaKelas.kelas:ID_KELAS,ID_TINGKAT,KODE_KELAS',
    //         'siswaKelas.kelas.tingkat:ID_TINGKAT,NAMA_TINGKATAN',
    //         'siswaKelas.tahunAjaran:KODE_TA,TA,SEMESTER',
    //     ])
    //         ->whereIn('ID_SISWA_KELAS', $riwayatSiswaKelas->pluck('ID_SISWA_KELAS'))
    //         ->get();

    //     Log::info("Rapor Data:", [
    //         'count' => $rapor->count(),
    //         'sample' => $rapor->take(3)->map(fn($r) => [
    //             'ID_SISWA_KELAS' => $r->ID_SISWA_KELAS,
    //             'KODE_MAPEL' => $r->KODE_MAPEL,
    //             'NILAI_AKHIR_MAPEL' => $r->NILAI_AKHIR_MAPEL,
    //             'KODE_TA' => $r->siswaKelas?->KODE_TA,
    //         ])->all(),
    //     ]);

    //     // Hitung statistik dengan bobot (UTS 30%, UAS 30%, Tugas 40%)
    //     // Ambil semua nilai komponen per mapel
    //     $dtNilai = DtNilai::whereIn(
    //         'ID_SISWA_KELAS',
    //         $riwayatSiswaKelas->pluck('ID_SISWA_KELAS')
    //     )->get();

    //     // Fetch semua mapel info untuk mapping kode ke nama
    //     $mapelMap = \App\Models\Kurikulum\MstMapel::pluck('NAMA_MAPEL', 'KODE_MAPEL')->toArray();

    //     // Group nilai komponen by ID_SISWA_KELAS dan KODE_MAPEL
    //     $nilaiPerMapel = []; // Format: [mapel_name => nilai_bobot]
    //     $nilaiTertinggiData = null; // [mapel_name => nilai, nilai => nilai]
    //     $nilaiTerendahData = null;

    //     foreach ($dtNilai as $item) {
    //         $key = $item->ID_SISWA_KELAS . '|' . $item->KODE_MAPEL;
    //         if (!isset($nilaiPerMapel[$key])) {
    //             $nilaiPerMapel[$key] = [
    //                 'id_siswa_kelas' => $item->ID_SISWA_KELAS,
    //                 'kode_mapel' => $item->KODE_MAPEL,
    //                 'nama_mapel' => $mapelMap[$item->KODE_MAPEL] ?? $item->KODE_MAPEL,
    //                 'tugas' => [],
    //                 'uts' => [],
    //                 'uas' => [],
    //             ];
    //         }

    //         $jenis = strtolower($item->JENIS_NILAI ?? '');
    //         $nilai = (float) $item->NILAI_KOMPONEN;

    //         if (strpos($jenis, 'tugas') !== false) {
    //             $nilaiPerMapel[$key]['tugas'][] = $nilai;
    //         } elseif (strpos($jenis, 'uts') !== false) {
    //             $nilaiPerMapel[$key]['uts'][] = $nilai;
    //         } elseif (strpos($jenis, 'uas') !== false) {
    //             $nilaiPerMapel[$key]['uas'][] = $nilai;
    //         }
    //     }

    //     // Hitung nilai akhir per mapel dengan bobot
    //     $nilaiAkhirPerMapel = [];
    //     foreach ($nilaiPerMapel as $key => $data) {
    //         $tugas = $data['tugas'] ? array_sum($data['tugas']) / count($data['tugas']) : 0;
    //         $uts = $data['uts'] ? array_sum($data['uts']) / count($data['uts']) : 0;
    //         $uas = $data['uas'] ? array_sum($data['uas']) / count($data['uas']) : 0;

    //         $nilaiBobot = ($tugas * 0.4) + ($uts * 0.3) + ($uas * 0.3);
    //         $nilaiAkhirPerMapel[] = [
    //             'kode_mapel' => $data['kode_mapel'],
    //             'nama_mapel' => $data['nama_mapel'],
    //             'nilai' => round($nilaiBobot, 2),
    //         ];
    //     }

    //     // Hitung statistik
    //     if (!empty($nilaiAkhirPerMapel)) {
    //         $nilaiList = array_column($nilaiAkhirPerMapel, 'nilai');
    //         $rataRata = round(array_sum($nilaiList) / count($nilaiList), 2);

    //         // Nilai tertinggi: cari mapel dengan nilai tertinggi
    //         usort($nilaiAkhirPerMapel, fn($a, $b) => $b['nilai'] <=> $a['nilai']);
    //         $nilaiTertinggiData = $nilaiAkhirPerMapel[0];
    //         $nilaiTertinggi = $nilaiTertinggiData['nilai'];

    //         // Nilai terendah: dari array yang sudah diurutkan, ambil yang terakhir
    //         $nilaiTerendahData = end($nilaiAkhirPerMapel);
    //         $nilaiTerendah = $nilaiTerendahData['nilai'];
    //     } else {
    //         $rataRata = 0;
    //         $nilaiTertinggi = 0;
    //         $nilaiTerendah = 0;
    //     }

    //     // Tren nilai akhir per tahun ajaran.
    //     $trenTahunAjaran = $rapor
    //         ->groupBy(function ($item) {
    //             $siswaKelas = $item->siswaKelas;
    //             $tahunAjaran = $this->normalizeTahunAjaranLabel(
    //                 optional($siswaKelas?->tahunAjaran)->TA,
    //                 $siswaKelas?->KODE_TA
    //             );

    //             return $tahunAjaran;
    //         })
    //         ->map(function ($items, $tahunAjaran) {
    //             $first = $items->first();
    //             $siswaKelas = $first?->siswaKelas;
    //             $nilai = $items
    //                 ->pluck('NILAI_AKHIR_MAPEL')
    //                 ->filter(fn($value) => $value !== null)
    //                 ->map(fn($value) => (float) $value)
    //                 ->values();

    //             return [
    //                 '_sort_ta' => $this->extractAcademicYearOrder($tahunAjaran, $siswaKelas?->KODE_TA),
    //                 '_sort_kode_ta' => (int) ($siswaKelas?->KODE_TA ?? 0),
    //                 '_sort_tingkat' => (int) (
    //                     optional($siswaKelas?->kelas)->ID_TINGKAT
    //                     ?? optional($first?->mapel)->ID_TINGKAT
    //                     ?? 0
    //                 ),
    //                 'urutan' => 0,
    //                 'kode_ta' => $siswaKelas?->KODE_TA,
    //                 'tahun_ajaran' => $tahunAjaran,
    //                 'tingkat' => optional(optional($siswaKelas?->kelas)->tingkat)->NAMA_TINGKATAN,
    //                 'nilai' => $nilai->isNotEmpty() ? round($nilai->avg(), 2) : 0,
    //                 'jumlah_mapel' => $items->count(),
    //                 'detail_mapel' => $items->map(function ($item) {
    //                     return [
    //                         'kode_mapel' => optional($item->mapel)->KODE_MAPEL ?? '-',
    //                         'mapel' => optional($item->mapel)->NAMA_MAPEL ?? '-',
    //                         'nama_mapel' => optional($item->mapel)->NAMA_MAPEL ?? '-',
    //                         'nilai' => round((float) $item->NILAI_AKHIR_MAPEL, 2),
    //                     ];
    //                 })->sortByDesc('nilai')->values()->all(),
    //             ];
    //         })
    //         ->sortBy(function ($item) {
    //             return sprintf(
    //                 '%010d-%010d-%010d',
    //                 $item['_sort_ta'],
    //                 $item['_sort_kode_ta'],
    //                 $item['_sort_tingkat']
    //             );
    //         })
    //         ->values()
    //         ->map(function ($item, $index) {
    //             unset(
    //                 $item['_sort_ta'],
    //                 $item['_sort_kode_ta'],
    //                 $item['_sort_tingkat']
    //             );

    //             $item['urutan'] = $index + 1;

    //             return $item;
    //         })
    //         ->all();

    //     $riwayatById = $riwayatSiswaKelas->keyBy('ID_SISWA_KELAS');
    //     $komponenTahunAjaran = $dtNilai
    //         ->groupBy(function ($item) use ($riwayatById) {
    //             $siswaKelas = $riwayatById->get($item->ID_SISWA_KELAS);

    //             return $this->normalizeTahunAjaranLabel(
    //                 optional($siswaKelas?->tahunAjaran)->TA,
    //                 $siswaKelas?->KODE_TA
    //             );
    //         })
    //         ->map(function ($items, $tahunAjaran) use ($riwayatById) {
    //             $first = $items->first();
    //             $siswaKelas = $riwayatById->get($first?->ID_SISWA_KELAS);

    //             $komponen = [
    //                 'tugas' => [],
    //                 'uts' => [],
    //                 'uas' => [],
    //             ];

    //             foreach ($items as $item) {
    //                 $jenis = strtolower((string) ($item->JENIS_NILAI ?? ''));
    //                 $nilai = (float) $item->NILAI_KOMPONEN;

    //                 if (str_contains($jenis, 'tugas')) {
    //                     $komponen['tugas'][] = $nilai;
    //                     continue;
    //                 }

    //                 if (str_contains($jenis, 'uts')) {
    //                     $komponen['uts'][] = $nilai;
    //                     continue;
    //                 }

    //                 if (str_contains($jenis, 'uas')) {
    //                     $komponen['uas'][] = $nilai;
    //                 }
    //             }

    //             $avg = static function (array $values): ?float {
    //                 return !empty($values)
    //                     ? round(array_sum($values) / count($values), 2)
    //                     : null;
    //             };

    //             $tugas = $avg($komponen['tugas']);
    //             $uts = $avg($komponen['uts']);
    //             $uas = $avg($komponen['uas']);
    //             $komponenTerisi = array_values(array_filter([$tugas, $uts, $uas], fn($value) => $value !== null));

    //             return [
    //                 '_sort_ta' => $this->extractAcademicYearOrder($tahunAjaran, $siswaKelas?->KODE_TA),
    //                 '_sort_kode_ta' => (int) ($siswaKelas?->KODE_TA ?? 0),
    //                 'kode_ta' => $siswaKelas?->KODE_TA,
    //                 'tahun_ajaran' => $tahunAjaran,
    //                 'tugas' => $tugas,
    //                 'uts' => $uts,
    //                 'uas' => $uas,
    //                 'rata_rata_komponen' => !empty($komponenTerisi) ? round(array_sum($komponenTerisi) / count($komponenTerisi), 2) : null,
    //             ];
    //         })
    //         ->sortBy(function ($item) {
    //             return sprintf(
    //                 '%010d-%010d',
    //                 $item['_sort_ta'],
    //                 $item['_sort_kode_ta']
    //             );
    //         })
    //         ->values()
    //         ->map(function ($item) {
    //             unset($item['_sort_ta'], $item['_sort_kode_ta']);
    //             return $item;
    //         })
    //         ->all();

    //     $tahunAjaranTerbaru = null;
    //     $detailMapelTerbaru = [];

    //     if (!empty($trenTahunAjaran)) {
    //         $terbaru = $trenTahunAjaran[array_key_last($trenTahunAjaran)];
    //         $tahunAjaranTerbaru = $terbaru['tahun_ajaran'] ?? null;
    //         $detailMapelTerbaru = $terbaru['detail_mapel'] ?? [];
    //     }

    //     return response()->json([
    //         'message' => 'Dashboard Siswa',
    //         'data' => [
    //             'statistik' => [
    //                 'rata_rata' => $rataRata,
    //                 'tertinggi' => $nilaiTertinggi,
    //                 'tertinggi_mapel' => $nilaiTertinggiData ? $nilaiTertinggiData['nama_mapel'] : null,
    //                 'terendah'  => $nilaiTerendah,
    //                 'terendah_mapel' => $nilaiTerendahData ? $nilaiTerendahData['nama_mapel'] : null,
    //             ],
    //             'tren_tahun_ajaran' => $trenTahunAjaran,
    //             'komponen_tahun_ajaran' => $komponenTahunAjaran,
    //             'tahun_ajaran_terbaru' => $tahunAjaranTerbaru,
    //             'detail_mapel_terbaru' => $detailMapelTerbaru,
    //             'nilai_akhir_per_mapel' => $nilaiAkhirPerMapel,
    //         ],
    //     ]);
    // }

    // protected function normalizeTahunAjaranLabel($tahunAjaran, $fallbackKodeTa = null): string
    // {
    //     $label = trim((string) $tahunAjaran);
    //     if ($label !== '') {
    //         return $label;
    //     }

    //     return (string) $fallbackKodeTa;
    // }

    // protected function extractAcademicYearOrder($tahunAjaran, $fallbackKodeTa = null): int
    // {
    //     if (preg_match('/(\d{4})/', (string) $tahunAjaran, $matches)) {
    //         return (int) $matches[1];
    //     }

    //     return is_numeric($fallbackKodeTa) ? (int) $fallbackKodeTa : 0;
    // }

    public function siswa(Request $request)
    {
        $user = Auth::user();

        if (!($user instanceof \App\Models\Siswa) && !($user instanceof \App\Models\Kurikulum\Siswa)) {
            return response()->json([
                'message' => 'Akun login bukan siswa.',
                'data'    => [
                    'summary' => [
                        'rata_rata_nilai'  => 0,
                        'nilai_tertinggi'  => 0,
                        'nilai_terendah'   => 0,
                        'total_semester'   => 0,
                    ],
                    'charts' => [
                        'nilai_per_semester' => [],
                    ],
                    'kelas'             => null,
                    'tahun_ajaran_aktif' => null,
                ],
            ], 200);
        }

        $tahunAjaranAktif  = $this->getTahunAjaranAktif();
        $requestedKodeTa   = $request->query('KODE_TA') ?: $request->query('TA');
        $requestedSemester = $this->normalizeSemesterLabel($request->query('SEMESTER'));
        $fallbackKodeTa    = $tahunAjaranAktif?->KODE_TA;
        $kodeTa            = $requestedKodeTa ?: $fallbackKodeTa;

        $availableTaRecords = DB::table('dt_nilai as n')
            ->join('siswa_kelas as sk', 'n.ID_SISWA_KELAS', '=', 'sk.ID_SISWA_KELAS')
            ->join('mst_mapel as m', 'n.KODE_MAPEL', '=', 'm.KODE_MAPEL')
            ->join('ref_ta as ta', 'm.KODE_TA', '=', 'ta.KODE_TA')
            ->where('sk.ID_SISWA_TETAP', $user->ID_SISWA_TETAP)
            ->select('ta.KODE_TA', 'ta.TA', 'ta.SEMESTER')
            ->distinct()
            ->orderByDesc('ta.KODE_TA')
            ->get()
            ->map(fn ($t) => [
                'KODE_TA'  => $t->KODE_TA,
                'TA_LABEL' => trim(($t->TA ?? '') . ' ' . ($t->SEMESTER ?? '')),
                'TA'       => $t->TA,
                'SEMESTER' => $t->SEMESTER,
                'ID'       => $t->KODE_TA,
            ])
            ->values();

        // Ambil data kelas siswa sebagai metadata. Periode nilai difilter dari mst_mapel.KODE_TA,
        // karena satu ID_SISWA_KELAS bisa memiliki nilai dari beberapa tahun ajaran.
        $siswaKelas = SiswaKelas::with(['kelas', 'siswa', 'tahunAjaran'])
            ->where('ID_SISWA_TETAP', $user->ID_SISWA_TETAP)
            ->when($kodeTa, fn ($query) => $query->where('KODE_TA', $kodeTa))
            ->orderByDesc('ID_SISWA_KELAS')
            ->first();

        if (!$siswaKelas) {
            $siswaKelas = SiswaKelas::with(['kelas', 'siswa', 'tahunAjaran'])
                ->where('ID_SISWA_TETAP', $user->ID_SISWA_TETAP)
                ->orderByDesc('ID_SISWA_KELAS')
                ->first();
        }

        $kodeTa = $siswaKelas?->KODE_TA ?: $kodeTa;

        if (!$siswaKelas) {
            return response()->json([
                'message' => 'Data kelas siswa belum ditemukan.',
                'data'    => [
                    'summary' => [
                        'rata_rata_nilai'  => 0,
                        'nilai_tertinggi'  => 0,
                        'nilai_terendah'   => 0,
                        'total_semester'   => 0,
                    ],
                    'charts' => [
                        'nilai_per_semester' => [],
                    ],
                    'kelas'              => null,
                    'tahun_ajaran_aktif' => $tahunAjaranAktif,
                    'available_ta'       => $availableTaRecords,
                ],
            ], 200);
        }

        $nilaiSemester   = $this->buildNilaiSemesterData($siswaKelas, $requestedKodeTa, $requestedSemester);
        $nilaiPerSemester = $nilaiSemester['per_semester'];

        $nilaiSemesterValues = collect($nilaiPerSemester)
            ->pluck('nilai')
            ->filter(fn ($value) => $value !== null);

        $rataRata       = $nilaiSemesterValues->count() > 0 ? round($nilaiSemesterValues->avg(), 2) : 0;
        $nilaiTertinggi = $nilaiSemesterValues->count() > 0 ? round($nilaiSemesterValues->max(), 2) : 0;
        $nilaiTerendah  = $nilaiSemesterValues->count() > 0 ? round($nilaiSemesterValues->min(), 2) : 0;

        return response()->json([
            'message' => 'Dashboard Siswa',
            'data'    => [
                'summary' => [
                    'rata_rata_nilai'  => $rataRata,
                    'nilai_tertinggi'  => $nilaiTertinggi,
                    'nilai_terendah'   => $nilaiTerendah,
                    'total_semester'   => count($nilaiPerSemester),
                ],
                'charts' => [
                    'nilai_per_semester' => $nilaiPerSemester,
                ],
                'kelas' => [
                    'ID_SISWA_KELAS' => $siswaKelas->ID_SISWA_KELAS,
                    'ID_KELAS'       => $siswaKelas->ID_KELAS,
                    'KODE_KELAS'     => optional($siswaKelas->kelas)->KODE_KELAS,
                ],
                'tahun_ajaran_aktif' => $tahunAjaranAktif,
                'available_ta'       => $availableTaRecords,
            ],
        ]);
    }

    /**
     * Dashboard Koordinator PKL.
     */
    public function koordinatorPkl(Request $request)
    {
        $user = Auth::user();

        $nipKaryawan = $user->NIP_KARYAWAN ?? $user->nip ?? null;

        if (!$nipKaryawan) {
            return response()->json([
                'message' => 'Akun login bukan karyawan.',
            ], 403);
        }

        $activeStudents = Siswa::where(function ($query) {
            $query->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
        })->count();

        $totalMitra = MitraPkl::count();
        $mitraAktif = MitraPkl::where('STATUS_MITRA_PKL', 'Aktif')->count();
        $mitraPengajuan = MitraPkl::where('STATUS_MITRA_PKL', 'Pengajuan')->count();
        $mitraTidakRelevan = MitraPkl::where('STATUS_MITRA_PKL', 'Tidak Relevan')->count();
        $totalSiswaPkl = PklSiswa::where('STATUS_PKL_SISWA', 'Aktif')->count();
        $siswaBelumPkl = max($activeStudents - $totalSiswaPkl, 0);

        $statusMitra = MitraPkl::select('STATUS_MITRA_PKL', DB::raw('COUNT(*) as total'))
            ->groupBy('STATUS_MITRA_PKL')
            ->orderByDesc('total')
            ->get()
            ->map(fn($item) => [
                'label' => $item->STATUS_MITRA_PKL ?? 'Tidak Diketahui',
                'value' => (int) $item->total,
            ])
            ->values()
            ->all();

        $startDate = $request->query('start_date');
        $endDate = $request->query('end_date');

        $trendPkl = PklSiswa::select(
                DB::raw("DATE_FORMAT(TGL_MULAI_PKL_SISWA, '%Y-%m') as periode"),
                DB::raw('COUNT(*) as total'),
            )
            ->whereNotNull('TGL_MULAI_PKL_SISWA')
            ->when($startDate, function ($query) use ($startDate) {
                $query->where('TGL_MULAI_PKL_SISWA', '>=', $startDate);
            })
            ->when($endDate, function ($query) use ($endDate) {
                $query->where('TGL_MULAI_PKL_SISWA', '<=', $endDate);
            })
            ->groupBy('periode')
            ->orderBy('periode')
            ->get()
            ->map(fn($item) => [
                'label' => $item->periode,
                'value' => (int) $item->total,
            ])
            ->values()
            ->all();

        $distribusiJarak = PklSiswa::select('JARAK_KE_MITRA', DB::raw('COUNT(*) as total'))
            ->whereNotNull('JARAK_KE_MITRA')
            ->groupBy('JARAK_KE_MITRA')
            ->orderByDesc('total')
            ->get()
            ->map(fn($item) => [
                'label' => $item->JARAK_KE_MITRA ?? 'Tidak Diketahui',
                'value' => (int) $item->total,
            ])
            ->values()
            ->all();

        $topMitra = PklSiswa::with('mitra_pkl')
            ->select('ID_MITRA_PKL', DB::raw('COUNT(*) as total'))
            ->whereNotNull('ID_MITRA_PKL')
            ->groupBy('ID_MITRA_PKL')
            ->orderByDesc('total')
            ->limit(6)
            ->get()
            ->map(fn($item) => [
                'label' => optional($item->mitra_pkl)->NAMA_MITRA_PKL ?? "Mitra #{$item->ID_MITRA_PKL}",
                'value' => (int) $item->total,
            ])
            ->values()
            ->all();

        return response()->json([
            'message' => 'Dashboard Koordinator PKL',
            'data' => [
                'meta' => [
                    'title' => 'Dashboard Koordinator PKL',
                    'subtitle' => 'Monitoring penempatan dan mitra PKL.',
                    'active_period' => 'Semua Tahun Ajaran',
                ],
                'summary' => [
                    'total_mitra' => (int) $totalMitra,
                    'mitra_aktif' => (int) $mitraAktif,
                    'mitra_pengajuan' => (int) $mitraPengajuan,
                    'mitra_tidak_relevan' => (int) $mitraTidakRelevan,
                    'total_siswa_pkl' => (int) $totalSiswaPkl,
                    'siswa_belum_pkl' => (int) $siswaBelumPkl,
                ],
                'charts' => [
                    'status_mitra' => $statusMitra,
                    'trend_pkl' => $trendPkl,
                    'distribusi_jarak' => $distribusiJarak,
                    'top_mitra' => $topMitra,
                ],
                'progress' => [
                    'total' => (int) $activeStudents,
                    'sudah' => (int) $totalSiswaPkl,
                    'belum' => (int) $siswaBelumPkl,
                ],
                'active_period' => null,
            ],
        ]);
    }

    /**
     * Dashboard Guru Mapel.
     */
    public function guruMapel(Request $request)
    {
        $user = Auth::user();

        if (!$user || !isset($user->NIP_KARYAWAN)) {
            return response()->json([
                'message' => 'Akun login bukan karyawan.',
                'data' => [
                    'meta' => [
                        'teacher' => ['name' => '-'],
                        'subject' => ['name' => 'Semua Mapel'],
                        'academic_period' => ['label' => '-'],
                        'class_count' => 0,
                        'today_activity' => [],
                    ],
                    'summary' => [
                        'total_mapel_diampu' => 0,
                        'total_atp' => 0,
                        'total_lesson_plan' => 0,
                        'total_kelas_terlibat' => 0,
                    ],
                    'charts' => [
                        'beban_mapel' => [],
                        'lesson_plan_status' => [],
                        'lesson_plan_per_kelas' => [],
                        'trend_lesson_plan' => [],
                        'nilai_per_kelas' => [],
                        'kategori_kkm_siswa' => [],
                        'nilai_per_jenis' => [],
                        'status_lp_per_mapel' => [],
                    ],
                    'insights' => [],
                    'quick_status' => [
                        'kelas_belum_diisi_nilai' => 0,
                        'lesson_plan_pending' => 0,
                        'siswa_remedial' => 0,
                    ],
                    'tahun_ajaran_aktif' => null,
                    'tahun_ajaran_filter' => null,
                ],
            ], 200);
        }

        $defaultTahunAjaran = $this->getTahunAjaranAktif();
        $requestedKodeTa = $request->query('KODE_TA');
        $requestedSemester = $request->query('SEMESTER');

        $tahunAjaranFilter = $requestedKodeTa
            ? RefTa::where('KODE_TA', $requestedKodeTa)->first()
            : $defaultTahunAjaran;

        $semesterFilter = $requestedSemester ?: optional($tahunAjaranFilter)->SEMESTER;
        $kodeTaFilter = optional($tahunAjaranFilter)->KODE_TA;

        // Normalisasi Semester untuk Query
        $dbSemester = $semesterFilter;
        if ($semesterFilter === '1') $dbSemester = 'Ganjil';
        if ($semesterFilter === '2') $dbSemester = 'Genap';

        // Ambil semua mapel yang diampu guru ini (Gunakan DB table untuk akurasi data)
        $guruMapelBaseQuery = DB::table('guru_mapel')
            ->join('mst_mapel', 'guru_mapel.KODE_MAPEL', '=', 'mst_mapel.KODE_MAPEL')
            ->where('guru_mapel.NIP_KARYAWAN', $user->NIP_KARYAWAN);

        $guruMapelRows = $kodeTaFilter
            ? (clone $guruMapelBaseQuery)->where('mst_mapel.KODE_TA', $kodeTaFilter)->select('guru_mapel.ID_GURU_MAPEL', 'guru_mapel.KODE_MAPEL', 'mst_mapel.NAMA_MAPEL', 'mst_mapel.KODE_TA')->get()
            : (clone $guruMapelBaseQuery)->select('guru_mapel.ID_GURU_MAPEL', 'guru_mapel.KODE_MAPEL', 'mst_mapel.NAMA_MAPEL', 'mst_mapel.KODE_TA')->get();

        $guruMapelIds = $guruMapelRows->pluck('ID_GURU_MAPEL')->filter()->values();
        $atpCount = $guruMapelIds->isNotEmpty()
            ? MstArahTujuanPembelajaran::whereIn('ID_GURU_MAPEL', $guruMapelIds)->count()
            : 0;

        $lessonPlansQuery = TrLessonPlan::with([
            'mapel:KODE_MAPEL,NAMA_MAPEL,KODE_TA',
            'kelas:ID_KELAS,KODE_KELAS',
            'atp.guru',
        ]);

        if ($kodeTaFilter) {
            $lessonPlansQuery->whereHas('mapel', function ($query) use ($kodeTaFilter) {
                $query->where('KODE_TA', $kodeTaFilter);
            });
        }

        $mapelGuruCodes = $guruMapelRows->pluck('KODE_MAPEL')->filter()->values()->all();
        if (!empty($mapelGuruCodes)) {
            $lessonPlansQuery->whereIn('KODE_MAPEL', $mapelGuruCodes);
        }

        $lessonPlans = $lessonPlansQuery->get();
        $totalLessonPlan = $lessonPlans->count();
        $totalKelasTerlibat = $lessonPlans->pluck('ID_KELAS')->filter()->unique()->count();
        $kodeMapelGuru = $guruMapelRows->pluck('KODE_MAPEL')->filter()->unique()->values();
        $kelasLessonPlanIds = $lessonPlans->pluck('ID_KELAS')->filter()->unique()->values();
        $lessonPlanPending = $lessonPlans
            ->filter(fn($item) => in_array($item->STATUS_LESSON_PLAN, ['Draft', 'Menunggu Verifikasi', 'Disiapkan'], true))
            ->count();

        $bebanMapel = $guruMapelRows
            ->map(fn($item) => [
                'label' => $item->NAMA_MAPEL ?? $item->KODE_MAPEL,
                'value' => 1,
            ])
            ->values()
            ->all();

        $lessonPlanStatus = $lessonPlans
            ->groupBy(fn($item) => $item->STATUS_LESSON_PLAN ?? 'Tidak Diketahui')
            ->map(fn($items, $label) => [
                'label' => $label,
                'value' => $items->count(),
            ])
            ->values()
            ->all();

        $lessonPlanPerKelas = $lessonPlans
            ->groupBy(fn($item) => optional($item->kelas)->KODE_KELAS ?? 'Belum Dipetakan')
            ->map(fn($items, $label) => [
                'label' => $label,
                'value' => $items->count(),
            ])
            ->sortByDesc('value')
            ->values()
            ->all();

        // 1. Trend Lesson Plan Bulanan (Area Chart)
        $monthsIndo = [
            '01' => 'Jan',
            '02' => 'Feb',
            '03' => 'Mar',
            '04' => 'Apr',
            '05' => 'Mei',
            '06' => 'Jun',
            '07' => 'Jul',
            '08' => 'Ags',
            '09' => 'Sep',
            '10' => 'Okt',
            '11' => 'Nov',
            '12' => 'Des'
        ];

        $trendLessonPlan = $lessonPlans
            ->groupBy(function ($item) {
                return $item->TGL_MULAI_LESSON_PLAN
                    ? $item->TGL_MULAI_LESSON_PLAN->format('Y-m')
                    : '';
            })
            ->filter(fn($items, $key) => $key !== '')
            ->sortBy(fn($items, $key) => $key)
            ->map(function ($items, $label) use ($monthsIndo) {
                $parts = explode('-', $label);
                $monthStr = $monthsIndo[$parts[1]] ?? $parts[1];
                return [
                    'label' => $monthStr . ' ' . $parts[0],
                    'raw' => $label,
                    'value' => $items->count(),
                ];
            })
            ->values()
            ->all();

        // 2. Status Lesson Plan per Mapel (Stacked Bar Chart)
        $statusLpPerMapel = $lessonPlans
            ->groupBy(function ($item) {
                // Fallback: Jika mapel langsung di LP kosong, coba ambil dari ATP
                return optional($item->mapel)->NAMA_MAPEL
                    ?? optional($item->atp?->guru?->mapel)->NAMA_MAPEL
                    ?? $item->KODE_MAPEL
                    ?? 'Mata Pelajaran';
            })
            ->map(function ($items, $mapelName) {
                $disetujui = $items->filter(fn($i) => in_array($i->STATUS_LESSON_PLAN, ['Validated', 'Terverifikasi', 'Disetujui'], true))->count();
                $revisi = $items->filter(fn($i) => in_array($i->STATUS_LESSON_PLAN, ['Revised', 'Perlu Revisi', 'Revisi', 'Rejected', 'Tolak'], true))->count();
                $draft = $items->count() - ($disetujui + $revisi);

                return [
                    'label' => strlen($mapelName) > 22 ? substr($mapelName, 0, 22) . '...' : $mapelName,
                    'full_label' => $mapelName,
                    'disetujui' => $disetujui,
                    'revisi' => $revisi,
                    'draft' => max(0, $draft),
                    'total' => $items->count(),
                ];
            })
            ->sortByDesc('total')
            ->values()
            ->all();

        // Subquery Nilai Siswa (Alur: Mapel -> Nilai -> Siswa Kelas)
        $nilaiSiswaSubquery = DB::table('dt_nilai')
            ->join('siswa_kelas', 'dt_nilai.ID_SISWA_KELAS', '=', 'siswa_kelas.ID_SISWA_KELAS')
            ->where('siswa_kelas.KODE_TA', $kodeTaFilter)
            ->whereIn('dt_nilai.KODE_MAPEL', $kodeMapelGuru->isNotEmpty() ? $kodeMapelGuru->all() : ['XXX'])
            ->select(
                'siswa_kelas.ID_SISWA_KELAS',
                'siswa_kelas.ID_KELAS',
                DB::raw('AVG(dt_nilai.NILAI_KOMPONEN) as rata_rata_siswa'),
            )
            ->groupBy('siswa_kelas.ID_SISWA_KELAS', 'siswa_kelas.ID_KELAS');

        // 3. Nilai Per Kelas (Vertical Bar Chart)
        $nilaiPerKelasRows = DB::query()
            ->fromSub($nilaiSiswaSubquery, 'nilai_siswa')
            ->join('mst_kelas', 'nilai_siswa.ID_KELAS', '=', 'mst_kelas.ID_KELAS')
            ->select(
                'mst_kelas.ID_KELAS',
                'mst_kelas.KODE_KELAS',
                DB::raw('ROUND(AVG(nilai_siswa.rata_rata_siswa), 2) as rata_rata_kelas'),
                DB::raw('COUNT(*) as total_siswa_dinilai'),
                DB::raw('SUM(CASE WHEN nilai_siswa.rata_rata_siswa < 75 THEN 1 ELSE 0 END) as siswa_remedial'),
            )
            ->groupBy('mst_kelas.ID_KELAS', 'mst_kelas.KODE_KELAS')
            ->orderBy('mst_kelas.KODE_KELAS')
            ->get();

        $nilaiPerKelas = $nilaiPerKelasRows
            ->map(function ($item) {
                $rataRata = (float) $item->rata_rata_kelas;

                return [
                    'label' => $item->KODE_KELAS ?? "Kelas #{$item->ID_KELAS}",
                    'value' => $rataRata,
                    'rata_rata' => $rataRata,
                    'total_siswa_dinilai' => (int) $item->total_siswa_dinilai,
                    'siswa_remedial' => (int) $item->siswa_remedial,
                    'status' => $rataRata >= 85 ? 'tinggi' : ($rataRata >= 75 ? 'sedang' : 'rendah'),
                ];
            })
            ->values()
            ->all();

        // 4. Sebaran Kategori KKM Siswa (Donut Chart)
        $sebaranKategoriRows = DB::query()
            ->fromSub($nilaiSiswaSubquery, 'nilai_siswa')
            ->select(
                DB::raw('SUM(CASE WHEN nilai_siswa.rata_rata_siswa >= 85 THEN 1 ELSE 0 END) as tinggi'),
                DB::raw('SUM(CASE WHEN nilai_siswa.rata_rata_siswa >= 75 AND nilai_siswa.rata_rata_siswa < 85 THEN 1 ELSE 0 END) as sedang'),
                DB::raw('SUM(CASE WHEN nilai_siswa.rata_rata_siswa < 75 THEN 1 ELSE 0 END) as remedial')
            )
            ->first();

        $kategoriKkmSiswa = [
            ['label' => 'Tinggi (≥85)', 'value' => (int) ($sebaranKategoriRows->tinggi ?? 0), 'color' => '#265f9c'],
            ['label' => 'Sedang (75-84)', 'value' => (int) ($sebaranKategoriRows->sedang ?? 0), 'color' => '#eda60f'],
            ['label' => 'Perlu Remedial (<75)', 'value' => (int) ($sebaranKategoriRows->remedial ?? 0), 'color' => '#c62828'],
        ];

        // 5. Rata-rata per Jenis Nilai
        $nilaiPerJenisRows = DB::table('dt_nilai')
            ->join('siswa_kelas', 'dt_nilai.ID_SISWA_KELAS', '=', 'siswa_kelas.ID_SISWA_KELAS')
            ->where('siswa_kelas.KODE_TA', $kodeTaFilter)
            ->whereIn('dt_nilai.KODE_MAPEL', $kodeMapelGuru->isNotEmpty() ? $kodeMapelGuru->all() : ['XXX'])
            ->select('dt_nilai.JENIS_NILAI', DB::raw('ROUND(AVG(dt_nilai.NILAI_KOMPONEN), 2) as rata_rata'))
            ->groupBy('dt_nilai.JENIS_NILAI')
            ->get();

        $nilaiPerJenis = $nilaiPerJenisRows->map(fn($item) => [
            'label' => $item->JENIS_NILAI,
            'full_label' => $item->JENIS_NILAI,
            'value' => (float) $item->rata_rata
        ])
            ->sortBy(function ($item) {
                // Urutkan TP1, TP2... agar rapi, NA_Sumatif di akhir
                if (str_starts_with($item['label'], 'TP')) {
                    return (int) substr($item['label'], 2);
                }
                return $item['label'] === 'NA_Sumatif' ? 99 : 90;
            })
            ->values()
            ->all();



        $kelasSudahDiisiNilaiIds = $nilaiPerKelasRows->pluck('ID_KELAS')->filter()->unique();
        $kelasBelumDiisiNilai = $kelasLessonPlanIds
            ->reject(fn($idKelas) => $kelasSudahDiisiNilaiIds->contains($idKelas))
            ->count();
        $totalSiswaRemedial = (int) $nilaiPerKelasRows->sum('siswa_remedial');

        $kelasNilaiTertinggi = collect($nilaiPerKelas)->sortByDesc('value')->first();
        $kelasNilaiTerendah = collect($nilaiPerKelas)->filter(fn($i) => $i['value'] > 0)->sortBy('value')->first();
        $jenisNilaiTerendah = collect($nilaiPerJenis)->sortBy('value')->first();

        $insights = collect([
            $kelasNilaiTertinggi
                ? "Kelas {$kelasNilaiTertinggi['label']} meraih rata-rata tertinggi ({$kelasNilaiTertinggi['value']}), pertahankan pendekatan ini."
                : null,
            $kelasNilaiTerendah && $kelasNilaiTerendah !== $kelasNilaiTertinggi
                ? "Perhatian disarankan pada kelas {$kelasNilaiTerendah['label']} dengan rata-rata ({$kelasNilaiTerendah['value']})."
                : null,
            $jenisNilaiTerendah
                ? "Komponen asesmen '{$jenisNilaiTerendah['full_label']}' mencatat rata-rata terendah ({$jenisNilaiTerendah['value']})."
                : null,
            $lessonPlanPending > 0
                ? "Terdapat {$lessonPlanPending} lesson plan yang masih berstatus draft atau menunggu verifikasi."
                : "Seluruh lesson plan yang tercatat pada periode ini telah tervalidasi dengan baik.",
            $totalSiswaRemedial > 0
                ? "Sebanyak {$totalSiswaRemedial} siswa berada di bawah ambang batas KKM dan memerlukan remedial."
                : null,
        ])->filter()->values()->all();

        $teacherName = $user->NAMA_KARYAWAN ?? $user->NAMA_LENGKAP_GELAR ?? 'Guru';

        return response()->json([
            'message' => 'Dashboard Guru Mapel',
            'data' => [
                'meta' => [
                    'teacher' => ['name' => $teacherName],
                    'subject' => [
                        'names' => $guruMapelRows->map(fn($gm) => $gm->NAMA_MAPEL ?? $gm->KODE_MAPEL)->unique()->values()->all(),
                    ],
                    'academic_period' => [
                        'label' => $tahunAjaranFilter?->TA ?? '-',
                    ],
                    'class_count' => (int) $totalKelasTerlibat,
                    'today_activity' => [
                        ['label' => "Mapel diampu: {$guruMapelRows->count()}", 'tone' => 'success'],
                        ['label' => "ATP dibuat: {$atpCount}", 'tone' => 'warning'],
                        ['label' => "Lesson Plan: {$totalLessonPlan}", 'tone' => 'info'],
                    ],
                ],
                'summary' => [
                    'total_mapel_diampu' => (int) $guruMapelRows->count(),
                    'total_atp' => (int) $atpCount,
                    'total_lesson_plan' => (int) $totalLessonPlan,
                    'total_kelas_terlibat' => (int) $totalKelasTerlibat,
                ],
                'charts' => [
                    'beban_mapel' => $bebanMapel,
                    'lesson_plan_status' => $lessonPlanStatus,
                    'lesson_plan_per_kelas' => $lessonPlanPerKelas,
                    'trend_lesson_plan' => $trendLessonPlan,
                    'nilai_per_kelas' => $nilaiPerKelas,
                    'kategori_kkm_siswa' => $kategoriKkmSiswa,
                    'nilai_per_jenis' => $nilaiPerJenis,
                    'status_lp_per_mapel' => $statusLpPerMapel,
                ],
                'insights' => $insights,
                'quick_status' => [
                    'kelas_belum_diisi_nilai' => $kelasBelumDiisiNilai,
                    'lesson_plan_pending' => $lessonPlanPending,
                    'siswa_remedial' => $totalSiswaRemedial,
                ],
                'tahun_ajaran_aktif' => $defaultTahunAjaran,
                'tahun_ajaran_filter' => $tahunAjaranFilter,
            ],
        ]);
    }

    /**
     * Dashboard Kepala Sekolah.
     */
    public function kepsek(Request $request)
    {
        try {
            $tahunAjaranAktif = $this->getTahunAjaranAktif();
            $filterContext = $this->resolveTahunAjaranFilter($request, $tahunAjaranAktif);
            $tahunAjaranFilter = $filterContext['tahun_ajaran_filter'] ?: $tahunAjaranAktif;
            $kodeTaFilter = $filterContext['kode_ta_filter'] ?: $tahunAjaranAktif?->KODE_TA;
            $semesterLabel = $filterContext['semester_label'];
            $semesterNumber = $filterContext['semester_number'];

            $summary = [
                'lesson_plan_draft' => TrLessonPlan::whereIn('STATUS_LESSON_PLAN', ['Draft', 'Menunggu Verifikasi'])
                    ->when($kodeTaFilter, function ($query) use ($kodeTaFilter) {
                        $query->whereHas('mapel', function ($mapelQuery) use ($kodeTaFilter) {
                            $mapelQuery->where('KODE_TA', $kodeTaFilter);
                        });
                    })
                    ->count(),
                'total_guru_aktif' => Karyawan::where(function ($query) {
                    $query->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                })->count(),
                'total_siswa_aktif' => $kodeTaFilter
                    ? Siswa::where('KODE_TA', $kodeTaFilter)
                    ->where(function ($query) {
                        $query->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                    })
                    ->count()
                    : 0,
                'kurikulum_aktif' => MstKurikulum::where('STATUS_KURIKULUM', 'Aktif')
                    ->where(function ($query) {
                        $query->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                    })
                    ->count(),
            ];

            Log::info('Total Siswa Aktif:', ['count' => $summary['total_siswa_aktif']]);

            $lessonPlanPending = TrLessonPlan::with(['atp.guru.karyawan', 'mapel', 'kelas'])
                ->whereIn('STATUS_LESSON_PLAN', ['Draft', 'Menunggu Verifikasi'])
                ->when($kodeTaFilter, function ($query) use ($kodeTaFilter) {
                    $query->whereHas('mapel', function ($mapelQuery) use ($kodeTaFilter) {
                        $mapelQuery->where('KODE_TA', $kodeTaFilter);
                    });
                })
                ->orderBy('TGL_MULAI_LESSON_PLAN', 'asc')
                ->limit(5)
                ->get()
                ->map(function ($item) {
                    $guru = optional(optional($item->atp)->guru)->karyawan;

                    return [
                        'id' => $item->ID_LESSON_PLAN,
                        'guru_nama' => $guru?->NAMA_LENGKAP_GELAR ?? $guru?->NAMA_KARYAWAN ?? '-',
                        'mapel_nama' => $item->mapel?->NAMA_MAPEL ?? $item->KODE_MAPEL,
                        'tanggal_mulai' => $item->TGL_MULAI_LESSON_PLAN?->format('d M Y') ?? '-',
                    ];
                });

            $guruSudahPlotting = DB::table('guru_mapel')
                ->join('mst_mapel', 'guru_mapel.KODE_MAPEL', '=', 'mst_mapel.KODE_MAPEL')
                ->when($kodeTaFilter, function ($query) use ($kodeTaFilter) {
                    $query->where('mst_mapel.KODE_TA', $kodeTaFilter);
                })
                ->select(DB::raw('COUNT(DISTINCT guru_mapel.NIP_KARYAWAN) as total'))
                ->value('total');

            $guruSudahATP = DB::table('mst_arah_tujuan_pembelajaran as atp')
                ->join('guru_mapel', 'atp.ID_GURU_MAPEL', '=', 'guru_mapel.ID_GURU_MAPEL')
                ->join('mst_mapel', 'guru_mapel.KODE_MAPEL', '=', 'mst_mapel.KODE_MAPEL')
                ->when($kodeTaFilter, function ($query) use ($kodeTaFilter) {
                    $query->where('mst_mapel.KODE_TA', $kodeTaFilter);
                })
                ->select(DB::raw('COUNT(DISTINCT atp.ID_GURU_MAPEL) as total'))
                ->value('total');

            $guruSudahLessonPlan = DB::table('tr_lesson_plan')
                ->join('mst_arah_tujuan_pembelajaran as atp', 'tr_lesson_plan.ID_ATP', '=', 'atp.ID_ATP')
                ->join('guru_mapel', 'atp.ID_GURU_MAPEL', '=', 'guru_mapel.ID_GURU_MAPEL')
                ->join('mst_mapel', 'guru_mapel.KODE_MAPEL', '=', 'mst_mapel.KODE_MAPEL')
                ->when($kodeTaFilter, function ($query) use ($kodeTaFilter) {
                    $query->where('mst_mapel.KODE_TA', $kodeTaFilter);
                })
                ->select(DB::raw('COUNT(DISTINCT atp.ID_GURU_MAPEL) as total'))
                ->value('total');

            $charts = [
                'kelengkapan_administrasi_guru' => [
                    ['label' => 'Sudah Plotting Mapel', 'value' => (int) $guruSudahPlotting],
                    ['label' => 'Sudah Buat ATP', 'value' => (int) $guruSudahATP],
                    ['label' => 'Sudah Buat Lesson Plan', 'value' => (int) $guruSudahLessonPlan],
                ],
                'distribusi_siswa_per_jurusan' => [],
                'rasio_gender_siswa' => [],
                'beban_mengajar_guru' => [],
            ];

            $charts['distribusi_siswa_per_jurusan'] = Siswa::select(
                'mst_siswa.ID_PROG_KEAHLIAN',
                'ref_program_keahlian.NAMA_PROG_KEAHLIAN',
                DB::raw('COUNT(*) as siswa_count'),
            )
                ->leftJoin('ref_program_keahlian', 'mst_siswa.ID_PROG_KEAHLIAN', '=', 'ref_program_keahlian.ID_PROG_KEAHLIAN')
                ->when($kodeTaFilter, fn ($query) => $query->where('mst_siswa.KODE_TA', $kodeTaFilter))
                ->where(function ($query) {
                    $query->whereNull('mst_siswa.IS_DELETE')->orWhere('mst_siswa.IS_DELETE', 0);
                })
                ->groupBy('mst_siswa.ID_PROG_KEAHLIAN', 'ref_program_keahlian.NAMA_PROG_KEAHLIAN')
                ->orderByDesc('siswa_count')
                ->get()
                ->map(function ($item) {
                    return [
                        'label' => $item->NAMA_PROG_KEAHLIAN ?? 'Tidak Ada Program',
                        'value' => (int) $item->siswa_count,
                    ];
                })
                ->toArray();

            $siswaLakiLaki = Siswa::when($kodeTaFilter, fn ($query) => $query->where('KODE_TA', $kodeTaFilter))
                ->where(function ($query) {
                    $query->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                })
                ->where('GENDER_SISWA', 'L')
                ->count();

            $siswaPerempuan = Siswa::when($kodeTaFilter, fn ($query) => $query->where('KODE_TA', $kodeTaFilter))
                ->where(function ($query) {
                    $query->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                })
                ->where('GENDER_SISWA', 'P')
                ->count();

            $charts['rasio_gender_siswa'] = [
                ['label' => 'Laki-laki', 'value' => (int) $siswaLakiLaki],
                ['label' => 'Perempuan', 'value' => (int) $siswaPerempuan],
            ];

            $charts['beban_mengajar_guru'] = GuruMapel::with('karyawan')
                ->join('mst_mapel', 'guru_mapel.KODE_MAPEL', '=', 'mst_mapel.KODE_MAPEL')
                ->when($kodeTaFilter, function ($query) use ($kodeTaFilter) {
                    $query->where('mst_mapel.KODE_TA', $kodeTaFilter);
                })
                ->select('guru_mapel.NIP_KARYAWAN', DB::raw('COUNT(*) as beban'))
                ->groupBy('guru_mapel.NIP_KARYAWAN')
                ->orderByDesc('beban')
                ->limit(5)
                ->get()
                ->map(function ($item) {
                    return [
                        'label' => $item->karyawan?->NAMA_LENGKAP_GELAR ?? $item->karyawan?->NAMA_KARYAWAN ?? $item->NIP_KARYAWAN,
                        'value' => (int) $item->beban,
                    ];
                });

            return response()->json([
                'message' => 'Dashboard Kepala Sekolah',
                'data' => [
                    'summary' => $summary,
                    'lesson_plan_pending' => $lessonPlanPending,
                    'charts' => $charts,
                    'semester' => $semesterNumber,
                    'semester_label' => $semesterLabel,
                    'tahun_ajaran_aktif' => $this->formatTahunAjaranResponse($tahunAjaranAktif),
                    'tahun_ajaran_filter' => $this->formatTahunAjaranResponse($tahunAjaranFilter),
                ],
            ]);
        } catch (\Exception $exception) {
            return response()->json([
                'message' => 'Gagal mengambil data dashboard Kepala Sekolah',
                'error' => $exception->getMessage(),
            ], 500);
        }
    }
}
