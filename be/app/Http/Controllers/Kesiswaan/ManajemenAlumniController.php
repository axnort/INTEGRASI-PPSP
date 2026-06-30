<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;
use App\Models\PertanyaanTracer;
use App\Models\Siswa;
use App\Models\TahunAjaran;
use App\Responses\ApiResponse;
use App\Support\SimpleXlsx;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ManajemenAlumniController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $request->integer('per_page', 10);

        $data = $this->alumniQuery($request)
            ->with(['tahunAjaran', 'programKeahlian'])
            ->withCount([
                'tracers as tracers_count' => function ($query) {
                    $this->applyTracerJawabanTerisiConstraint($query);
                },
            ])
            ->orderByDesc('ID_SISWA_TETAP')
            ->paginate($perPage);

        return ApiResponse::success([
            'data' => $data->items(),
            'meta' => [
                'page' => $data->currentPage(),
                'pages' => $data->lastPage(),
                'per_page' => $data->perPage(),
                'total' => $data->total(),
            ],
            'filters' => [
                'tahun_ajaran' => TahunAjaran::query()
                    ->orderByDesc('KODE_TA')
                    ->get(['KODE_TA', 'TA', 'SEMESTER']),
            ],
        ], 'Data alumni berhasil diambil');
    }

    public function show($id)
    {
        $data = Siswa::with([
            'tahunAjaran',
            'programKeahlian',
            'riwayatKelas',
            'tracers' => fn ($query) => $query->with('pertanyaanTracer')->orderBy('ID_MST_PERTANYAAN'),
        ])->where('ID_SISWA_TETAP', $id)
          ->whereNotNull('TAHUN_LULUS')
          ->where('IS_DELETE', 0)
          ->first();

        if (!$data) {
            return ApiResponse::error('Data alumni tidak ditemukan', 404);
        }

        return ApiResponse::success($data, 'Detail alumni berhasil diambil');
    }

    public function exportExcel(Request $request): BinaryFileResponse|JsonResponse
    {
        $questions = PertanyaanTracer::query()
            ->where('IS_DELETE', 0)
            ->orderBy('ID_MST_PERTANYAAN')
            ->get(['ID_MST_PERTANYAAN', 'PERTANYAAN_TRACER']);

        $alumni = $this->alumniQuery($request)
            ->with(['tahunAjaran', 'tracers'])
            ->orderByDesc('TAHUN_LULUS')
            ->orderBy('NAMA_SISWA_TETAP')
            ->get();

        $fileName = 'tracer-study-alumni-' . now()->format('Ymd-His') . '.xlsx';
        $tempPath = tempnam(storage_path('app'), 'tracer-study-alumni-');

        if ($tempPath === false) {
            return ApiResponse::error('File export sementara gagal dibuat', 500);
        }

        file_put_contents($tempPath, SimpleXlsx::create(
            $this->buildTracerRows($alumni, $questions),
            $this->tracerColumnWidths(11 + $questions->count()),
            'Tracer Study Alumni',
            1,
            'FF265F9C',
            true
        ));

        return response()->download($tempPath, $fileName, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0',
        ])->deleteFileAfterSend(true);
    }

    private function alumniQuery(Request $request): Builder
    {
        $search = trim((string) $request->query('search', ''));
        $kodeTA = $request->query('kode_ta');
        $tahunLulus = $request->query('tahun_lulus');

        return Siswa::query()
            ->whereNotNull('TAHUN_LULUS')
            ->where('IS_DELETE', 0)
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($subQuery) use ($search) {
                    $subQuery->where('NAMA_SISWA_TETAP', 'like', '%' . $search . '%')
                        ->orWhere('NISN_SISWA', 'like', '%' . $search . '%');
                });
            })
            ->when($kodeTA !== null && $kodeTA !== '', function ($query) use ($kodeTA) {
                $query->where('KODE_TA', $kodeTA);
            })
            ->when($tahunLulus !== null && $tahunLulus !== '', function ($query) use ($tahunLulus) {
                $query->where('TAHUN_LULUS', $tahunLulus);
            });
    }

    private function buildTracerRows($alumni, $questions): array
    {
        $headers = [
            'No',
            'NISN',
            'NIK',
            'Nama Alumni',
            'Jenis Kelamin',
            'Tahun Lulus',
            'Tahun Ajaran',
            'No. HP',
            'Email',
            'Alamat',
            'Status Pengisian',
        ];

        foreach ($questions as $question) {
            $headers[] = 'Q' . $question->ID_MST_PERTANYAAN . ' - ' . $question->PERTANYAAN_TRACER;
        }

        $rows = [$headers];

        foreach ($alumni as $index => $siswa) {
            $answers = $siswa->tracers->keyBy('ID_MST_PERTANYAAN');
            $tahunAjaran = collect([
                $siswa->tahunAjaran?->TA,
                $siswa->tahunAjaran?->SEMESTER,
            ])->filter()->implode(' - ');

            $row = [
                $index + 1,
                $siswa->NISN_SISWA,
                $siswa->NIK_SISWA,
                $siswa->NAMA_SISWA_TETAP,
                $siswa->GENDER_SISWA,
                $siswa->TAHUN_LULUS,
                $tahunAjaran ?: $siswa->KODE_TA,
                $siswa->NO_HP_SISWA,
                $siswa->EMAIL_SISWA,
                $this->formatAlamat($siswa),
                $this->hasTracerJawabanTerisi($siswa->tracers) ? 'Sudah Mengisi' : 'Belum Mengisi',
            ];

            foreach ($questions as $question) {
                $row[] = $answers->get($question->ID_MST_PERTANYAAN)?->JAWABAN_PERTANYAAN ?? '';
            }

            $rows[] = $row;
        }

        return $rows;
    }

    private function tracerColumnWidths(int $columnCount): array
    {
        $widths = [
            'A' => 6,
            'B' => 18,
            'C' => 18,
            'D' => 28,
            'E' => 18,
            'F' => 16,
            'G' => 22,
            'H' => 18,
            'I' => 28,
            'J' => 42,
            'K' => 18,
        ];

        for ($index = 12; $index <= $columnCount; $index++) {
            $widths[$this->columnName($index)] = 45;
        }

        return $widths;
    }

    private function columnName(int $index): string
    {
        $name = '';

        while ($index > 0) {
            $index--;
            $name = chr(65 + ($index % 26)) . $name;
            $index = intdiv($index, 26);
        }

        return $name;
    }

    private function formatAlamat(Siswa $siswa): string
    {
        return collect([
            $siswa->ALAMAT_JALAN_SISWA,
            $siswa->RT_SISWA ? 'RT ' . $siswa->RT_SISWA : null,
            $siswa->RW_SISWA ? 'RW ' . $siswa->RW_SISWA : null,
            $siswa->KELURAHAN_SISWA,
            $siswa->KECAMATAN_SISWA,
            $siswa->KOTA_KAB_SISWA,
            $siswa->PROVINSI_SISWA,
            $siswa->KODE_POS_SISWA,
        ])->filter()->implode(', ');
    }

    private function applyTracerJawabanTerisiConstraint(Builder $query): void
    {
        $query->whereNotNull('JAWABAN_PERTANYAAN')
            ->whereRaw("TRIM(JAWABAN_PERTANYAAN) != ''");
    }

    private function hasTracerJawabanTerisi($tracers): bool
    {
        return $tracers->contains(function ($tracer) {
            return trim((string) $tracer->JAWABAN_PERTANYAAN) !== '';
        });
    }
}
