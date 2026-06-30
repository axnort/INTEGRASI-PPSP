<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreJurnalGuruRequest;
use App\Http\Requests\UpdateJurnalGuruRequest;
use App\Http\Requests\ValidateJurnalGuruRequest;
use App\Http\Requests\RejectJurnalGuruRequest;
use App\Http\Requests\SignJurnalGuruRequest;
use App\Http\Resources\JurnalGuruResource;
use App\Models\JurnalMengajar;
use App\Models\PresensiKaryawan;
use App\Models\DtJurnalGuru;
use App\Responses\ApiResponse;
use App\Services\LessonPlanService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class JurnalGuruController extends Controller
{
    protected LessonPlanService $lessonPlanService;

    public function __construct(LessonPlanService $lessonPlanService)
    {
        $this->lessonPlanService = $lessonPlanService;
    }
    /**
     * Display a listing of the jurnal guru.
     */
    public function index(Request $request): JsonResponse
    {
        $user = Auth::user();
        $nip = $user->NIP_KARYAWAN;

        \Log::info('JurnalGuru Index - User NIP: ' . $nip);

        $query = JurnalMengajar::where('STATUS_JURNAL_MENGAJAR', '!=', 'Dihapus')
            ->with(['guru', 'validator', 'detailJurnal.lessonPlan.mapel', 'detailJurnal.lessonPlan.kelas']);
        
        $menus = $user->getAccessibleMenus();
        
        $hasValidateReject = collect($menus)->contains(fn($m) => 
            in_array($m->nama_menu, ['jurnal_guru_validate', 'jurnal_guru_reject']));
        $hasSign = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'jurnal_guru_sign');
        
        if ($hasValidateReject) {
            // Operator: see all
        } elseif ($hasSign && !$hasValidateReject) {
            // Kepala Sekolah: see only validated/signed
            $query = $query->whereIn('STATUS_JURNAL_MENGAJAR', ['Sudah Divalidasi', 'Sudah Ditandatangani']);
        } else {
            // Karyawan: see only their own
            $query = $query->where('NIP_KARYAWAN', $nip);
        }

        // Apply search filter
        if ($request->has('filter') && $request->input('filter') !== '') {
            $filter = $request->input('filter');
            $query = $query->where(function ($q) use ($filter) {
                $q->whereHas('guru', function ($subQ) use ($filter) {
                    $subQ->where('NIP_KARYAWAN', 'like', "%{$filter}%")
                         ->orWhere('NAMA_KARYAWAN', 'like', "%{$filter}%");
                })
                ->orWhere('KETUGASAN_GURU', 'like', "%{$filter}%");
            });
        }

        // Apply status filter
        if ($request->has('status_jurnal_mengajar') && $request->input('status_jurnal_mengajar') !== 'Semua Status') {
            $status = $request->input('status_jurnal_mengajar');
            $query = $query->where('STATUS_JURNAL_MENGAJAR', 'like', "{$status}%");
        }

        $perPage = $request->input('per_page', 10);
        $jurnal = $query->orderBy('TGL_PENYERAHAN', 'desc')
            ->paginate($perPage);

        \Log::info('JurnalGuru Query Result: ' . $jurnal->total() . ' records found');

        $data = JurnalGuruResource::collection($jurnal);

        return ApiResponse::success([
            'items' => $data,
            'pagination' => [
                'currentPage' => $jurnal->currentPage(),
                'lastPage' => $jurnal->lastPage(),
                'perPage' => $jurnal->perPage(),
                'total' => $jurnal->total(),
                'nextPageUrl' => $jurnal->nextPageUrl(),
                'prevPageUrl' => $jurnal->previousPageUrl(),
            ]
        ], 'Data jurnal guru berhasil diambil');
    }

    /**
     * Store a newly created jurnal guru in database.
     */
    public function store(StoreJurnalGuruRequest $request): JsonResponse
    {
        $user = Auth::user();
        $menus = $user->getAccessibleMenus();
        
        $hasCreatePermission = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'jurnal_guru_create');
        
        if (!$hasCreatePermission) {
            return ApiResponse::error('Anda tidak memiliki izin untuk membuat Jurnal Guru.', 403);
        }

        $nip = $user->NIP_KARYAWAN;
        $tanggal = $request->tanggal;

        // Check if this is a revision from rejected entry
        $fromId = $request->from_id_jurnal_mengajar ?? null;
        if ($fromId) {
            $jurnalAsli = JurnalMengajar::find($fromId);
            if (!$jurnalAsli) {
                return ApiResponse::error('Jurnal asli tidak ditemukan', 404);
            }
            
            // Verify it's the owner and jurnal is rejected
            if ($jurnalAsli->NIP_KARYAWAN !== $nip) {
                return ApiResponse::error('Anda tidak memiliki akses ke jurnal tersebut', 403);
            }
            
            if (!str_starts_with($jurnalAsli->STATUS_JURNAL_MENGAJAR, 'Ditolak')) {
                return ApiResponse::error('Hanya jurnal dengan status Ditolak yang dapat diperbaiki', 403);
            }
        }

        // Validate lesson plans: all submitted IDs must be valid for the given date
        if ($request->has('detailJurnal')) {
            $submittedIds = collect($request->detailJurnal)
                ->pluck('id_lesson_plan')
                ->filter()
                ->unique()
                ->values();

            if ($submittedIds->isNotEmpty()) {
                $invalidIds = $this->lessonPlanService->getInvalidIds($submittedIds, $tanggal);
                if ($invalidIds->isNotEmpty()) {
                    return ApiResponse::error(
                        'Lesson plan dengan ID [' . $invalidIds->join(', ') . '] tidak berlaku pada tanggal ' . $tanggal . '.',
                        422
                    );
                }
            }
        }

        $jurnal = JurnalMengajar::create([
            'NIP_KARYAWAN' => $nip,
            'TGL_PENYERAHAN' => now()->toDateString(),
            'KETUGASAN_GURU' => $request->ketugasan_guru,
            'MINGGU_KE' => $request->minggu_ke,
            'STATUS_JURNAL_MENGAJAR' => 'Menunggu',
        ]);

        if ($request->has('detailJurnal')) {
            foreach ($request->detailJurnal as $detail) {
                $jurnal->detailJurnal()->create([
                    'ID_LESSON_PLAN' => $detail['id_lesson_plan'] ?: null,
                    'DT_TGL_JURNAL_GURU' => $detail['dt_tgl_jurnal_guru'] ?? null,
                    'DT_WAKTU_MULAI_GURU' => $detail['dt_waktu_mulai_guru'] ?? null,
                    'DT_WAKTU_SELESAI_GURU' => $detail['dt_waktu_selesai_guru'] ?? null,
                    'DT_KEGIATAN_GURU' => $detail['dt_kegiatan_guru'] ?? null,
                    'DT_INDIKATOR_GURU' => $detail['dt_indikator_guru'] ?? null,
                    'DT_TARGET_GURU' => $detail['dt_target_guru'] ?? null,
                    'DT_KENDALA_GURU' => $detail['dt_kendala_guru'] ?? null,
                    'DT_SOLUSI_GURU' => $detail['dt_solusi_guru'] ?? null,
                    'DT_KET_GURU' => $detail['dt_ket_guru'] ?? null,
                ]);
            }
        }

        $jurnal->load(['validator', 'detailJurnal.lessonPlan.mapel', 'detailJurnal.lessonPlan.kelas']);

        return ApiResponse::success(
            new JurnalGuruResource($jurnal),
            'Jurnal guru berhasil disimpan',
            201
        );
    }

    /**
     * Display the specified jurnal guru.
     */
    public function show(int $id_jurnal_guru): JsonResponse
    {
        $jurnal = JurnalMengajar::where('STATUS_JURNAL_MENGAJAR', '!=', 'Dihapus')
            ->with(['validator', 'detailJurnal.lessonPlan.mapel', 'detailJurnal.lessonPlan.kelas'])
            ->findOrFail($id_jurnal_guru);

        $user = Auth::user();
        $isOwner = $jurnal->NIP_KARYAWAN === $user->NIP_KARYAWAN;
        
        $menus = $user->getAccessibleMenus();
        
        if ($isOwner) {
            // Owner
        } else {
            $hasValidateReject = collect($menus)->contains(fn($m) => 
                in_array($m->nama_menu, ['jurnal_guru_validate', 'jurnal_guru_reject']));
            $hasSign = collect($menus)->contains(fn($m) => 
                $m->nama_menu === 'jurnal_guru_sign');
            
            if ($hasValidateReject) {
                // Operator
            } elseif ($hasSign && !$hasValidateReject) {
                if (!in_array($jurnal->STATUS_JURNAL_MENGAJAR, ['Sudah Divalidasi', 'Sudah Ditandatangani'])) {
                    return ApiResponse::error('Jurnal belum divalidasi', 403);
                }
            } else {
                return ApiResponse::error('Unauthorized', 403);
            }
        }

        return ApiResponse::success(
            new JurnalGuruResource($jurnal),
            'Data jurnal guru berhasil diambil'
        );
    }

    /**
     * Update the specified jurnal guru in database.
     */
    public function update(UpdateJurnalGuruRequest $request, int $id_jurnal_guru): JsonResponse
    {
        $user = Auth::user();
        $menus = $user->getAccessibleMenus();
        
        $hasUpdatePermission = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'jurnal_guru_update');
        
        if (!$hasUpdatePermission) {
            return ApiResponse::error('Anda tidak memiliki izin untuk mengubah Jurnal Guru.', 403);
        }

        $jurnal = JurnalMengajar::where('STATUS_JURNAL_MENGAJAR', '!=', 'Dihapus')
            ->findOrFail($id_jurnal_guru);

        if ($jurnal->NIP_KARYAWAN !== $user->NIP_KARYAWAN) {
            return ApiResponse::error('Unauthorized', 403);
        }

        if ($jurnal->STATUS_JURNAL_MENGAJAR !== 'Menunggu') {
            return ApiResponse::error('Hanya dapat mengubah jurnal dengan status Menunggu', 403);
        }

        if ($request->has('detailJurnal')) {
            $tanggal = $request->tanggal ?? $jurnal->TGL_PENYERAHAN->toDateString();
            $submittedIds = collect($request->detailJurnal)
                ->pluck('id_lesson_plan')
                ->filter()
                ->unique()
                ->values();

            if ($submittedIds->isNotEmpty()) {
                $invalidIds = $this->lessonPlanService->getInvalidIds($submittedIds, $tanggal);
                if ($invalidIds->isNotEmpty()) {
                    return ApiResponse::error(
                        'Lesson plan dengan ID [' . $invalidIds->join(', ') . '] tidak berlaku pada tanggal ' . $tanggal . '.',
                        422
                    );
                }
            }
        }

        $jurnal->update([
            'KETUGASAN_GURU' => $request->ketugasan_guru,
            'MINGGU_KE' => $request->minggu_ke,
        ]);

        if ($request->has('detailJurnal')) {
            $jurnal->detailJurnal()->delete();
            foreach ($request->detailJurnal as $detail) {
                $jurnal->detailJurnal()->create([
                    'ID_LESSON_PLAN' => $detail['id_lesson_plan'] ?: null,
                    'DT_TGL_JURNAL_GURU' => $detail['dt_tgl_jurnal_guru'] ?? null,
                    'DT_WAKTU_MULAI_GURU' => $detail['dt_waktu_mulai_guru'] ?? null,
                    'DT_WAKTU_SELESAI_GURU' => $detail['dt_waktu_selesai_guru'] ?? null,
                    'DT_KEGIATAN_GURU' => $detail['dt_kegiatan_guru'] ?? null,
                    'DT_INDIKATOR_GURU' => $detail['dt_indikator_guru'] ?? null,
                    'DT_TARGET_GURU' => $detail['dt_target_guru'] ?? null,
                    'DT_KENDALA_GURU' => $detail['dt_kendala_guru'] ?? null,
                    'DT_SOLUSI_GURU' => $detail['dt_solusi_guru'] ?? null,
                    'DT_KET_GURU' => $detail['dt_ket_guru'] ?? null,
                ]);
            }
        }

        $jurnal->load(['validator', 'detailJurnal.lessonPlan.mapel', 'detailJurnal.lessonPlan.kelas']);

        return ApiResponse::success(
            new JurnalGuruResource($jurnal),
            'Jurnal guru berhasil diperbarui'
        );
    }

    /**
     * Remove the specified jurnal guru from database.
     */
    public function destroy(int $id_jurnal_guru): JsonResponse
    {
        $jurnal = JurnalMengajar::where('STATUS_JURNAL_MENGAJAR', '!=', 'Dihapus')
            ->findOrFail($id_jurnal_guru);

        if ($jurnal->STATUS_JURNAL_MENGAJAR !== 'Menunggu') {
            return ApiResponse::error('Jurnal hanya dapat dihapus jika statusnya masih Menunggu', 403);
        }

        $jurnal->update([
            'STATUS_JURNAL_MENGAJAR' => 'Dihapus',
        ]);

        return ApiResponse::success(null, 'Jurnal guru berhasil dihapus');
    }

    public function validateJurnal(ValidateJurnalGuruRequest $request, $id_jurnal_guru): JsonResponse
    {
        try {
            $jurnal = JurnalMengajar::find($id_jurnal_guru);

            if (!$jurnal) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            if ($jurnal->STATUS_JURNAL_MENGAJAR !== 'Menunggu') {
                return ApiResponse::error('Jurnal dengan status ini tidak dapat divalidasi', 403);
            }

            $validatedData = $request->validated();
            $nip = Auth::user()->NIP_KARYAWAN;

            $status = 'Sudah Divalidasi';
            if (!empty($validatedData['catatan_validasi'])) {
                $status .= '#' . $validatedData['catatan_validasi'];
            }

            $jurnal->update([
                'STATUS_JURNAL_MENGAJAR' => $status,
                'NIP_VALIDATOR_PENGAJARAN' => $nip,
            ]);

            // Auto-create presensi guru when jurnal is validated
            $this->autoCreatePresensiGuru($jurnal);

            $jurnal->load(['validator', 'detailJurnal.lessonPlan.mapel', 'detailJurnal.lessonPlan.kelas']);

            return ApiResponse::success(
                new JurnalGuruResource($jurnal),
                'Jurnal Guru berhasil divalidasi'
            );

        } catch (\Exception $e) {
            return ApiResponse::error('Gagal memvalidasi data: ' . $e->getMessage(), 500);
        }
    }

    public function rejectJurnal(RejectJurnalGuruRequest $request, $id_jurnal_guru): JsonResponse
    {
        try {
            $jurnal = JurnalMengajar::find($id_jurnal_guru);

            if (!$jurnal) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            if ($jurnal->STATUS_JURNAL_MENGAJAR !== 'Menunggu') {
                return ApiResponse::error('Jurnal dengan status ini tidak dapat ditolak', 403);
            }

            $validatedData = $request->validated();
            $nip = Auth::user()->NIP_KARYAWAN;

            $jurnal->update([
                'STATUS_JURNAL_MENGAJAR' => 'Ditolak#' . ($validatedData['catatan_validasi'] ?? ''),
                'NIP_VALIDATOR_PENGAJARAN' => $nip,
            ]);

            $jurnal->load(['validator', 'detailJurnal.lessonPlan.mapel', 'detailJurnal.lessonPlan.kelas']);

            return ApiResponse::success(
                new JurnalGuruResource($jurnal),
                'Jurnal Guru berhasil ditolak'
            );

        } catch (\Exception $e) {
            return ApiResponse::error('Gagal menolak data: ' . $e->getMessage(), 500);
        }
    }

    public function signJurnal(SignJurnalGuruRequest $request, $id_jurnal_guru): JsonResponse
    {
        try {
            $jurnal = JurnalMengajar::find($id_jurnal_guru);

            if (!$jurnal) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            if (!str_starts_with($jurnal->STATUS_JURNAL_MENGAJAR, 'Sudah Divalidasi')) {
                return ApiResponse::error('Jurnal harus sudah divalidasi sebelum ditandatangani', 403);
            }

            $jurnal->update([
                'STATUS_JURNAL_MENGAJAR' => 'Sudah Ditandatangani',
            ]);

            $jurnal->load(['validator', 'detailJurnal.lessonPlan.mapel', 'detailJurnal.lessonPlan.kelas']);

            return ApiResponse::success(
                new JurnalGuruResource($jurnal),
                'Jurnal Guru berhasil ditandatangani'
            );

        } catch (\Exception $e) {
            return ApiResponse::error('Gagal menandatangani data: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Auto-create presensi guru from jurnal lesson plan times.
     * Takes earliest jam_mulai and latest jam_selesai from all detail jurnal entries.
     */
    private function autoCreatePresensiGuru(JurnalMengajar $jurnal): void
    {
        try {
            // Get all detail jurnal with their times
            $details = $jurnal->detailJurnal()
                ->with('lessonPlan')
                ->whereNotNull('DT_WAKTU_MULAI_GURU')
                ->whereNotNull('DT_WAKTU_SELESAI_GURU')
                ->get();

            if ($details->isEmpty()) {
                return; // No times available, skip presensi creation
            }

            // Find earliest start time and latest end time
            $jammulai = $details->map(fn($d) => $d->DT_WAKTU_MULAI_GURU)->min();
            $jamSelesai = $details->map(fn($d) => $d->DT_WAKTU_SELESAI_GURU)->max();

            if (!$jammulai || !$jamSelesai) {
                return;
            }

            // Combine with submission date to create DATETIME
            $waktuMasuk = $jurnal->TGL_PENYERAHAN->format('Y-m-d') . ' ' . $jammulai;
            $waktuKeluar = $jurnal->TGL_PENYERAHAN->format('Y-m-d') . ' ' . $jamSelesai;

            // Create or update presensi for this date
            PresensiKaryawan::updateOrCreate(
                [
                    'NIP_KARYAWAN' => $jurnal->NIP_KARYAWAN,
                    'WAKTU_MASUK' => $waktuMasuk,
                ],
                [
                    'WAKTU_KELUAR' => $waktuKeluar,
                    'STATUS_PRESENSI_KARYAWAN' => 'Divalidasi',
                ]
            );
        } catch (\Exception $e) {
            // Log error but don't fail the jurnal creation
            \Log::error('Failed to auto-create presensi guru: ' . $e->getMessage());
        }
    }
}

