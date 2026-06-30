<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;
use App\Models\Siswa;
use App\Models\ProgramKeahlian;
use App\Models\Tracer;
use App\Models\TahunAjaran;
use App\Responses\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

class DashboardAlumniController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $latestLimit = max(1, min($request->integer('latest_limit', 8), 20));
        $campusLimit = max(1, min($request->integer('campus_limit', 6), 12));

        $alumni = $this->alumniQuery($request)
            ->with(['tahunAjaran', 'tracers.pertanyaanTracer', 'programKeahlian'])
            ->orderByDesc('TAHUN_LULUS')
            ->orderBy('NAMA_SISWA_TETAP')
            ->get();

        $summaries = $alumni
            ->map(fn (Siswa $siswa) => $this->formatAlumniSummary($siswa))
            ->values();

        // Gunakan data_get agar aman dari error Undefined Key
        $answeredSummaries = $summaries
            ->filter(fn ($item) => data_get($item, 'sudah_mengisi'))
            ->values();

        $unansweredSummaries = $summaries
            ->filter(fn ($item) => !data_get($item, 'sudah_mengisi'))
            ->values();

        $statusCounts = [
            'bekerja' => $answeredSummaries->filter(fn($a) => in_array('bekerja', data_get($a, 'statuses', [])))->count(),
            'tidak_bekerja' => $answeredSummaries->filter(fn($a) => in_array('tidak_bekerja', data_get($a, 'statuses', [])))->count(),
            'kuliah' => $answeredSummaries->filter(fn($a) => in_array('kuliah', data_get($a, 'statuses', [])))->count(),
            'wirausaha' => $answeredSummaries->filter(fn($a) => in_array('wirausaha', data_get($a, 'statuses', [])))->count(),
            'lainnya' => $answeredSummaries->filter(fn($a) => in_array('lainnya', data_get($a, 'statuses', [])))->count(),
        ];

        // --- VISUALISASI 1: Top 5 Perusahaan & Top 5 Universitas ---
        $topCompanies = $answeredSummaries
            ->map(fn($item) => data_get($item, 'perusahaan'))
            ->filter()
            ->countBy()
            ->sortDesc()
            ->take(5)
            ->map(fn($count, $name) => ['label' => $name, 'total' => $count])
            ->values();

        $topUniversities = $answeredSummaries
            ->map(fn($item) => data_get($item, 'perguruan_tinggi'))
            ->filter()
            ->countBy()
            ->sortDesc()
            ->take(5)
            ->map(fn($count, $name) => ['label' => $name, 'total' => $count])
            ->values();

        // --- VISUALISASI 2: Tren Masa Tunggu Kerja (Average) ---
        $trenMasaTunggu = $answeredSummaries
            ->groupBy('tahun_lulus')
            ->map(function (Collection $items, $tahun) {
                $avg = $items->avg(function ($i) {
                    $val = data_get($i, 'details.bekerja.masa_tunggu');
                    return is_numeric($val) ? (float) $val : null;
                });
                return [
                    'tahun_lulus' => $tahun,
                    'rata_rata_bulan' => round($avg ?? 0, 1)
                ];
            })
            ->sortBy('tahun_lulus')
            ->values();

        $campusCounts = $answeredSummaries
            ->map(fn($item) => data_get($item, 'perguruan_tinggi'))
            ->filter()
            ->countBy()
            ->sortDesc();

        $totalTerserap = $answeredSummaries->filter(function ($alumni) {
            $activeStatuses = ['bekerja', 'kuliah', 'wirausaha'];
            return count(array_intersect($activeStatuses, data_get($alumni, 'statuses', []))) > 0;
        })->count();

        $totalAlumni = $summaries->count();
        $persentaseKeterserapan = $totalAlumni > 0 ? round(($totalTerserap / $totalAlumni) * 100, 1) : 0;

        $ringkasan = [
            'total_alumni' => $totalAlumni,
            'sudah_mengisi' => $answeredSummaries->count(),
            'belum_mengisi' => $unansweredSummaries->count(),
            'total_terserap' => $totalTerserap,
            'persentase_keterserapan' => $persentaseKeterserapan,
            'bekerja' => $statusCounts['bekerja'],
            'tidak_bekerja' => $statusCounts['tidak_bekerja'],
            'kuliah' => $statusCounts['kuliah'],
            'wirausaha' => $statusCounts['wirausaha'],
            'perguruan_tinggi' => $campusCounts->count(),
            'alumni_mengisi_perguruan_tinggi' => $answeredSummaries
                ->filter(fn ($item) => filled(data_get($item, 'perguruan_tinggi')))
                ->count(),
        ];

        $trenAngkatan = $summaries
            ->groupBy(fn (array $item) => data_get($item, 'tahun_lulus', 'Tidak diketahui'))
            ->map(function (Collection $items, string $tahunLulus) {
                $filledItems = $items->filter(fn ($item) => data_get($item, 'sudah_mengisi'));
                return [
                    'tahun_lulus' => $tahunLulus,
                    'total' => $items->count(),
                    'sudah_mengisi' => $filledItems->count(),
                    'bekerja' => $filledItems->filter(fn($a) => in_array('bekerja', data_get($a, 'statuses', [])))->count(),
                    'tidak_bekerja' => $filledItems->filter(fn($a) => in_array('tidak_bekerja', data_get($a, 'statuses', [])))->count(),
                    'kuliah' => $filledItems->filter(fn($a) => in_array('kuliah', data_get($a, 'statuses', [])))->count(),
                    'wirausaha' => $filledItems->filter(fn($a) => in_array('wirausaha', data_get($a, 'statuses', [])))->count(),
                    'lainnya' => $filledItems->filter(fn($a) => in_array('lainnya', data_get($a, 'statuses', [])))->count(),
                ];
            })
            ->sortByDesc(fn ($item) => is_numeric($item['tahun_lulus']) ? (int) $item['tahun_lulus'] : 0)
            ->values();

        return ApiResponse::success([
                'ringkasan' => $ringkasan,
                'status_alumni' => $this->formatStatusDistribution($statusCounts, $answeredSummaries->count()),
                'tren_angkatan' => $trenAngkatan,
                'top_5_perusahaan' => $topCompanies,
                'top_5_universitas' => $topUniversities,
                'tren_masa_tunggu' => $trenMasaTunggu,
                'alumni_belum_mengisi' => $unansweredSummaries,
                'alumni_per_status_raw' => $answeredSummaries,
                'daftar_tahun_ajaran' => TahunAjaran::query()
                    ->orderByDesc('KODE_TA')
                    ->get(['KODE_TA', 'TA', 'SEMESTER']),
                'daftar_tahun' => Siswa::whereNotNull('TAHUN_LULUS')->where('IS_DELETE', 0)->distinct()->orderByDesc('TAHUN_LULUS')->pluck('TAHUN_LULUS'),
                'daftar_jurusan' => ProgramKeahlian::query()
                    ->whereHas('siswas', fn (Builder $query) => $query->whereNotNull('TAHUN_LULUS'))
                    ->orderBy('NAMA_PROG_KEAHLIAN')
                    ->pluck('NAMA_PROG_KEAHLIAN'),
        ], 'Dashboard tracer berhasil diambil');
    }

    private function alumniQuery(Request $request): Builder
    {
        $query = Siswa::query()->whereNotNull('TAHUN_LULUS')->where('IS_DELETE', 0);
        if ($request->filled('kode_ta')) {
            $query->where('KODE_TA', $request->kode_ta);
        }
        if ($request->filled('tahun_lulus')) {
            $query->where('TAHUN_LULUS', $request->tahun_lulus);
        }
        if ($request->filled('jurusan')) {
            $query->whereHas('programKeahlian', function ($q) use ($request) {
                $q->where('NAMA_PROG_KEAHLIAN', $request->jurusan);
            });
        }
        return $query;
    }

    private function formatAlumniSummary(Siswa $siswa): array
    {
        $answers = $siswa->tracers
            ->map(fn ($tracer) => [
                'question_id' => (int) $tracer->ID_MST_PERTANYAAN,
                'answer' => trim((string) $tracer->JAWABAN_PERTANYAAN),
            ])
            ->filter(fn ($item) => $item['answer'] !== '')
            ->values();

        $statuses = $this->resolveStatuses($answers);
        $getAns = fn($id) => $answers->firstWhere('question_id', $id)['answer'] ?? '-';

        $rawLinearitas = strtolower($this->firstFilledAnswer($answers, [15, 21, 26]) ?? '-');
        $linearitasLabel = (str_contains($rawLinearitas, 'ya') || str_contains($rawLinearitas, 'linear')) ? 'Linear' : ($rawLinearitas === '-' ? '-' : 'Tidak Linear');

        $alamatLengkap = collect([
            $siswa->ALAMAT_JALAN_SISWA,
            $siswa->RT_SISWA ? "RT {$siswa->RT_SISWA}" : null,
            $siswa->RW_SISWA ? "RW {$siswa->RW_SISWA}" : null,
            $siswa->KELURAHAN_SISWA,
            $siswa->KECAMATAN_SISWA,
            $siswa->KOTA_KAB_SISWA
        ])->filter()->implode(', ');

        $tujuan = '-';
        if (in_array('bekerja', $statuses) && $getAns(11) !== '-') $tujuan = $getAns(11);
        elseif (in_array('kuliah', $statuses) && $getAns(24) !== '-') $tujuan = $getAns(24);
        elseif (in_array('wirausaha', $statuses) && $getAns(22) !== '-') $tujuan = $getAns(22);
        elseif ($getAns(6) !== '-') $tujuan = $getAns(6);

        return [
            'id' => $siswa->ID_SISWA_TETAP,
            'nisn' => $siswa->NISN_SISWA,
            'nama' => $siswa->NAMA_SISWA_TETAP,
            'jurusan' => $siswa->programKeahlian?->NAMA_PROG_KEAHLIAN,
            'tahun_lulus' => $siswa->TAHUN_LULUS,
            'jenis_kelamin' => $siswa->GENDER_SISWA ?? '-',
            'no_hp' => $getAns(5) !== '-' ? $getAns(5) : ($siswa->NO_HP_SISWA ?? '-'),
            'alamat' => $alamatLengkap ?: '-',
            'sudah_mengisi' => $answers->isNotEmpty(),
            'statuses' => $statuses,
            'details' => [
                'linearitas' => $linearitasLabel,
                'bekerja' => [
                    'perusahaan' => $getAns(11),
                    'jabatan' => $getAns(10),
                    'masa_tunggu' => $getAns(8),
                    'lokasi' => collect([$getAns(13), $getAns(12), $getAns(14)])->filter(fn ($value) => $value !== '-')->implode(', ') ?: '-',
                    'pendapatan' => $getAns(28) !== '-' ? $getAns(28) : $getAns(27),
                ],
                'wirausaha' => [
                    'detail_usaha' => $getAns(22) !== '-' ? $getAns(22) : $getAns(19),
                    'lokasi' => collect([$getAns(17), $getAns(16), $getAns(18)])->filter(fn ($value) => $value !== '-')->implode(', ') ?: '-',
                    'pendapatan' => $getAns(30) !== '-' ? $getAns(30) : $getAns(29),
                ],
                'kuliah' => [
                    'kampus' => $getAns(24),
                    'prodi_jenjang' => collect([$getAns(23), $getAns(25)])->filter(fn ($value) => $value !== '-')->implode(' - ') ?: '-',
                    'pendapatan_ganda' => $this->firstFilledAnswer($answers, [32, 31, 34, 33]) ?? '-',
                ],
            ],
            'perusahaan' => $getAns(11) !== '-' ? $getAns(11) : null,
            'perguruan_tinggi' => $getAns(24) !== '-' ? $getAns(24) : null,
            'linearitas_table' => $linearitasLabel,
            'tujuan_display' => $tujuan
        ];
    }

    private function resolveStatuses(Collection $answers): array
    {
        $activity = mb_strtolower(trim((string) ($answers->firstWhere('question_id', 6)['answer'] ?? '')));
        if ($activity === '') return [];
        $statuses = [];

        $activity = preg_replace('/\s+/u', ' ', $activity) ?? $activity;
        $activityWithoutNegativeWork = str_replace(
            ['belum bekerja', 'belum kerja', 'tidak bekerja', 'tidak kerja'],
            '',
            $activity
        );

        if (str_contains($activity, 'kuliah') || str_contains($activity, 'studi')) $statuses[] = 'kuliah';
        if (str_contains($activityWithoutNegativeWork, 'bekerja') || str_contains($activityWithoutNegativeWork, 'kerja')) $statuses[] = 'bekerja';
        if (str_contains($activity, 'wirausaha') || str_contains($activity, 'bisnis') || str_contains($activity, 'usaha')) $statuses[] = 'wirausaha';
        if (
            str_contains($activity, 'belum bekerja')
            || str_contains($activity, 'belum kerja')
            || str_contains($activity, 'tidak bekerja')
            || str_contains($activity, 'tidak kerja')
            || str_contains($activity, 'menganggur')
        ) {
            $statuses[] = 'tidak_bekerja';
        }
        if (str_contains($activity, 'lain')) $statuses[] = 'lainnya';
        if (empty($statuses) && filled($answers->firstWhere('question_id', 11)['answer'] ?? '')) $statuses[] = 'bekerja';
        if (empty($statuses)) $statuses[] = 'tidak_bekerja';
        return array_unique($statuses);
    }

    private function firstFilledAnswer(Collection $answers, array $questionIds): ?string
    {
        foreach ($questionIds as $questionId) {
            $answer = trim((string) ($answers->firstWhere('question_id', $questionId)['answer'] ?? ''));
            if ($answer !== '') {
                return $answer;
            }
        }
        return null;
    }

    private function statusLabel(string $status): string
    {
        return match ($status) {
            'bekerja' => 'Bekerja',
            'tidak_bekerja' => 'Tidak Bekerja',
            'kuliah' => 'Kuliah',
            'wirausaha' => 'Wirausaha',
            default => 'Tidak Bekerja',
        };
    }

    private function formatStatusDistribution(array $statusCounts, int $totalAnswered): array
    {
        return collect([
            ['key' => 'bekerja', 'label' => 'Bekerja'],
            ['key' => 'kuliah', 'label' => 'Kuliah'],
            ['key' => 'wirausaha', 'label' => 'Wirausaha'],
            ['key' => 'tidak_bekerja', 'label' => 'Tidak Bekerja'],
            ['key' => 'lainnya', 'label' => 'Lainnya'],
        ])->map(function ($item) use ($statusCounts, $totalAnswered) {
            $total = $statusCounts[$item['key']] ?? 0;
            return [
                ...$item,
                'total' => $total,
                'persentase' => $totalAnswered > 0 ? round(($total / $totalAnswered) * 100, 1) : 0,
            ];
        })->values()->all();
    }
}
