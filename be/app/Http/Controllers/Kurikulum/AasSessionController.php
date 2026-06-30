<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Models\Kurikulum\AasSession;
use App\Models\Kurikulum\RefTa;
use App\Models\Kurikulum\SiswaKelas;
use App\Services\AttendanceAiService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class AasSessionController extends Controller
{
    public function __construct(
        private AttendanceAiService $attendanceAiService
    ) {
    }

    public function index(Request $request)
    {
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $query = AasSession::with([
            'jadwal.kelas',
            'jadwal.mapel',
        ])->withCount('results');

        if ($request->filled('ID_TR_JADWAL')) {
            $query->where('ID_TR_JADWAL', $request->ID_TR_JADWAL);
        }

        $sessions = $query
            ->orderBy('aasSession_id', 'desc')
            ->paginate($perPage)
            ->appends($request->query());

        return response()->json([
            'message' => 'Data session attendance AI berhasil diambil',
            'data' => $sessions->items(),
            'meta' => [
                'page' => $sessions->currentPage(),
                'pages' => $sessions->lastPage(),
                'per_page' => $sessions->perPage(),
                'total' => $sessions->total(),
            ],
        ], 200);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'ID_TR_JADWAL' => 'required|exists:tr_jadwal,ID_TR_JADWAL',
            'classroom_image' => 'required|file|image',
            'dataset_dir' => 'nullable|string|max:255',
            'output_path' => 'nullable|string|max:255',
            'force_rebuild_gallery' => 'nullable|boolean',
            'match_threshold' => 'nullable|numeric',
            'min_face_size' => 'nullable|integer|min:1',
        ]);

        $aiResponse = $this->attendanceAiService->detectAttendance(
            $request->file('classroom_image'),
            [
                'dataset_dir' => $validated['dataset_dir'] ?? null,
                'output_path' => $validated['output_path'] ?? null,
                'force_rebuild_gallery' => $validated['force_rebuild_gallery'] ?? null,
                'match_threshold' => $validated['match_threshold'] ?? null,
                'min_face_size' => $validated['min_face_size'] ?? null,
            ]
        );

        if (!$aiResponse['success']) {
            $session = AasSession::create([
                'ID_TR_JADWAL' => $validated['ID_TR_JADWAL'],
                'outputPath' => $aiResponse['output_path'],
                'elapsedTime' => $aiResponse['elapsed_time'],
                'errorMessage' => $aiResponse['message'],
            ]);

            $session->load(['jadwal.kelas', 'jadwal.mapel', 'results']);

            return response()->json([
                'message' => 'Deteksi attendance AI gagal diproses',
                'data' => [
                    'session' => $session,
                    'results' => [],
                    'output_image_endpoint' => null,
                    'ai_error' => $aiResponse['error'],
                ],
            ], $aiResponse['status_code'] >= 400 ? $aiResponse['status_code'] : 500);
        }

        $mappedResults = $this->attendanceAiService->mapDetectionResults($aiResponse['results']);

        $session = DB::transaction(function () use ($validated, $aiResponse, $mappedResults) {
            $session = AasSession::create([
                'ID_TR_JADWAL' => $validated['ID_TR_JADWAL'],
                'outputPath' => $aiResponse['output_path'],
                'elapsedTime' => $aiResponse['elapsed_time'],
                'errorMessage' => null,
            ]);

            if (!empty($mappedResults)) {
                $session->results()->createMany($mappedResults);
            }

            return $session;
        });

        $session->load([
            'jadwal.kelas',
            'jadwal.mapel',
            'results' => fn ($query) => $query->orderBy('face_index', 'asc'),
        ]);

        return response()->json([
            'message' => 'Deteksi attendance AI berhasil diproses',
            'data' => [
                'session' => $session,
                'results' => $session->results,
                'output_image_endpoint' => '/api/attendance-ai/show/' . $session->aasSession_id . '/image',
            ],
        ], 201);
    }

    public function show(AasSession $aasSession)
    {
        $aasSession->load([
            'jadwal.kelas',
            'jadwal.mapel',
            'results' => fn ($query) => $query->orderBy('face_index', 'asc'),
        ]);

        return response()->json([
            'message' => 'Detail session attendance AI berhasil diambil',
            'data' => $aasSession,
        ], 200);
    }

    public function confirm(AasSession $aasSession)
    {
        $aasSession->load([
            'jadwal.kelas',
            'jadwal.mapel',
            'results' => fn ($query) => $query->orderBy('face_index', 'asc'),
        ]);

        if ($aasSession->results->isEmpty()) {
            return response()->json([
                'message' => 'Session attendance AI belum memiliki hasil deteksi.',
                'data' => [
                    'session' => $aasSession,
                    'mapped_presensi' => [],
                    'unmatched_results' => [],
                ],
            ], 422);
        }

        $mappedPresensi = $this->buildMappedPresensi($aasSession);

        return response()->json([
            'message' => 'Hasil attendance AI siap diterapkan ke presensi manual.',
            'data' => [
                'session' => $aasSession,
                'mapped_presensi' => $mappedPresensi['mapped'],
                'unmatched_results' => $mappedPresensi['unmatched'],
            ],
        ], 200);
    }

    public function cancel(AasSession $aasSession)
    {
        $aasSession->update([
            'errorMessage' => 'User membatalkan session',
        ]);

        return response()->json([
            'message' => 'Session attendance AI berhasil dibatalkan',
            'data' => $aasSession->fresh(),
        ], 200);
    }

    public function results(AasSession $aasSession)
    {
        $results = $aasSession->results()
            ->orderBy('face_index', 'asc')
            ->get();

        return response()->json([
            'message' => 'Hasil deteksi attendance AI berhasil diambil',
            'data' => $results,
        ], 200);
    }

    public function showImage(AasSession $aasSession)
    {
        if (blank($aasSession->outputPath)) {
            return response()->json([
                'message' => 'File hasil deteksi tidak tersedia.',
            ], 404);
        }

        $disk = Storage::disk('local');
        if (!$disk->exists($aasSession->outputPath)) {
            return response()->json([
                'message' => 'File hasil deteksi tidak ditemukan.',
            ], 404);
        }

        return response()->file($disk->path($aasSession->outputPath));
    }

    public function destroy(AasSession $aasSession)
    {
        $outputPath = $aasSession->outputPath;

        DB::transaction(function () use ($aasSession) {
            $aasSession->results()->delete();
            $aasSession->delete();
        });

        if (filled($outputPath)) {
            $disk = Storage::disk('local');
            if ($disk->exists($outputPath)) {
                $disk->delete($outputPath);
            }
        }

        return response()->json([
            'message' => 'Session attendance AI berhasil dihapus',
        ], 200);
    }

    private function buildMappedPresensi(AasSession $aasSession): array
    {
        $jadwal = $aasSession->jadwal;
        if (!$jadwal || !$jadwal->ID_KELAS) {
            return [
                'mapped' => [],
                'unmatched' => $aasSession->results->map(fn ($result) => [
                    'aasResult_id' => $result->aasResult_id,
                    'label' => $result->label,
                    'face_index' => $result->face_index,
                    'reason' => 'Jadwal tidak memiliki kelas yang valid.',
                ])->values()->all(),
            ];
        }

        $currentTa = RefTa::where('IS_CURRENT', 1)->first();

        $siswaKelas = SiswaKelas::with('siswa')
            ->where('ID_KELAS', $jadwal->ID_KELAS)
            ->when($currentTa, function ($query) use ($currentTa) {
                $query->where('KODE_TA', $currentTa->KODE_TA);
            })
            ->get();

        $indexedByNisn = $siswaKelas
            ->filter(fn ($item) => filled(optional($item->siswa)->NISN_SISWA))
            ->keyBy(fn ($item) => (string) optional($item->siswa)->NISN_SISWA);

        $mapped = [];
        $unmatched = [];
        $seenStudentIds = [];

        foreach ($aasSession->results as $result) {
            if (($result->status ?? null) !== 'recognized') {
                $unmatched[] = [
                    'aasResult_id' => $result->aasResult_id,
                    'label' => $result->label,
                    'face_index' => $result->face_index,
                    'reason' => 'Status hasil bukan recognized.',
                ];
                continue;
            }

            $nisn = $this->extractNisnFromLabel($result->label);
            if (!$nisn) {
                $unmatched[] = [
                    'aasResult_id' => $result->aasResult_id,
                    'label' => $result->label,
                    'face_index' => $result->face_index,
                    'reason' => 'Format label tidak valid untuk parsing NISN.',
                ];
                continue;
            }

            $siswaKelasRow = $indexedByNisn->get($nisn);
            if (!$siswaKelasRow) {
                $unmatched[] = [
                    'aasResult_id' => $result->aasResult_id,
                    'label' => $result->label,
                    'face_index' => $result->face_index,
                    'reason' => 'NISN dari label tidak ditemukan pada daftar siswa jadwal ini.',
                ];
                continue;
            }

            if (in_array($siswaKelasRow->ID_SISWA_KELAS, $seenStudentIds, true)) {
                $unmatched[] = [
                    'aasResult_id' => $result->aasResult_id,
                    'label' => $result->label,
                    'face_index' => $result->face_index,
                    'reason' => 'Siswa yang sama sudah dipetakan dari hasil lain.',
                ];
                continue;
            }

            $seenStudentIds[] = $siswaKelasRow->ID_SISWA_KELAS;

            $mapped[] = [
                'aasResult_id' => $result->aasResult_id,
                'ID_SISWA_KELAS' => $siswaKelasRow->ID_SISWA_KELAS,
                'ID_SISWA_TETAP' => $siswaKelasRow->ID_SISWA_TETAP,
                'NISN_SISWA' => optional($siswaKelasRow->siswa)->NISN_SISWA,
                'NAMA_SISWA_TETAP' => optional($siswaKelasRow->siswa)->NAMA_SISWA_TETAP,
                'STATUS_PRESENSI_SISWA' => 'Hadir',
                'label' => $result->label,
                'face_index' => $result->face_index,
            ];
        }

        return [
            'mapped' => array_values($mapped),
            'unmatched' => array_values($unmatched),
        ];
    }

    private function extractNisnFromLabel(?string $label): ?string
    {
        if (!filled($label) || strtoupper((string) $label) === 'UNKNOWN') {
            return null;
        }

        $parts = explode('_', (string) $label, 2);
        $nisn = trim($parts[0] ?? '');

        return $nisn !== '' ? $nisn : null;
    }
}
