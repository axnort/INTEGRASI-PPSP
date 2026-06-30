<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreJurnalWaliRequest;
use App\Http\Requests\UpdateJurnalWaliRequest;
use App\Http\Requests\ValidateJurnalWaliRequest;
use App\Http\Requests\RejectJurnalWaliRequest;
use App\Http\Requests\SignJurnalWaliRequest;
use App\Http\Resources\JurnalWaliResource;
use App\Http\Resources\JurnalWaliCollection;
use App\Models\JurnalWali;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Auth;

class JurnalWaliController extends Controller
{
    /**
     * Display a listing of the jurnal wali.
     */
    public function index(Request $request): JsonResponse
    {
        $user = Auth::user();
        $nip = $user->NIP_KARYAWAN;
        $statusFilter = $request->query('status_jurnal_wali', '');

        \Log::info('JurnalWali Index - User NIP: ' . $nip);

        $query = JurnalWali::where('STATUS_JURNAL_WALI', '!=', 'Dihapus')
            ->with(['validator', 'detailJurnal']);
        
        // Get menus using the method directly (not $user->menus)
        $menus = $user->getAccessibleMenus();
        
        // Visibility rules based on user role:
        // - Karyawan (no workflow permissions): See only their own
        // - Operator (has validate/reject): See all
        // - Kepala Sekolah (has only sign): See only validated/signed
        $hasValidateReject = collect($menus)->contains(fn($m) => 
            in_array($m->nama_menu, ['jurnal_wali_validate', 'jurnal_wali_reject']));
        $hasSign = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'jurnal_wali_sign');
        
        if ($hasValidateReject) {
            // Operator: see all
        } elseif ($hasSign && !$hasValidateReject) {
            // Kepala Sekolah: see only validated/signed
            $query = $query->where(function ($q) {
                $q->where('STATUS_JURNAL_WALI', 'Sudah Ditandatangani')
                    ->orWhere('STATUS_JURNAL_WALI', 'Sudah Divalidasi')
                    ->orWhere('STATUS_JURNAL_WALI', 'like', 'Sudah Divalidasi#%');
            });
        } else {
            // Karyawan: see only their own
            $query = $query->where('NIP_KARYAWAN', $nip);
        }

        // Apply status filter
        if ($statusFilter && $statusFilter !== 'Semua Status') {
            $query = $query->where(function ($q) use ($statusFilter) {
                $q->where('STATUS_JURNAL_WALI', $statusFilter)
                    ->orWhere('STATUS_JURNAL_WALI', 'like', $statusFilter . '#%');
            });
        }

        $jurnal = $query->orderBy('TGL_PENYERAHAN_WALI', 'desc')
            ->paginate(10);

        \Log::info('JurnalWali Query Result: ' . $jurnal->total() . ' records found');

        $data = JurnalWaliResource::collection($jurnal);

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
        ], 'Data jurnal wali berhasil diambil');
    }

    /**
     * Store a newly created jurnal wali in database.
     */
    public function store(StoreJurnalWaliRequest $request): JsonResponse
    {
        $user = Auth::user();
        $menus = $user->getAccessibleMenus();
        
        // Check if user has permission to create jurnal_wali (only Guru and Operator)
        $hasCreatePermission = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'jurnal_wali_create');
        
        if (!$hasCreatePermission) {
            return ApiResponse::error('Anda tidak memiliki izin untuk membuat Jurnal Wali. Hanya Guru dan Operator yang dapat membuat Jurnal Wali.', 403);
        }

        $nip = $user->NIP_KARYAWAN;

        $jurnal = JurnalWali::create([
            'NIP_KARYAWAN' => $nip,
            'TGL_PENYERAHAN_WALI' => now()->toDateString(),
            'KETUGASAN_WALI' => $request->ketugasan_wali,
            'MINGGU_WALI' => $request->minggu_wali,
            'STATUS_JURNAL_WALI' => 'Menunggu',
        ]);

        // Create detail records
        if ($request->has('detailJurnal')) {
            foreach ($request->detailJurnal as $detail) {
                $jurnal->detailJurnal()->create([
                    'DT_TGL_JURNAL_WALI' => $detail['dt_tgl_jurnal_wali'] ?? null,
                    'DT_PROGRAM_WALI' => $detail['dt_program_wali'] ?? null,
                    'DT_KEGIATAN_WALI' => $detail['dt_kegiatan_wali'] ?? null,
                    'DT_INDIKATOR_WALI' => $detail['dt_indikator_wali'] ?? null,
                    'DT_SASARAN_WALI' => $detail['dt_sasaran_wali'] ?? null,
                    'DT_TARGET_WALI' => $detail['dt_target_wali'] ?? null,
                    'DT_KENDALA_WALI' => $detail['dt_kendala_wali'] ?? null,
                    'DT_SARAN_WALI' => $detail['dt_saran_wali'] ?? null,
                    'DT_SOLUSI_WALI' => $detail['dt_solusi_wali'] ?? null,
                    'DT_KET_WALI' => $detail['dt_ket_wali'] ?? null,
                ]);
            }
        }

        $jurnal->load(['validator', 'detailJurnal']);

        return ApiResponse::success(
            new JurnalWaliResource($jurnal),
            'Jurnal wali berhasil disimpan',
            201
        );
    }

    /**
     * Display the specified jurnal wali.
     */
    public function show(int $id_jurnal_wali): JsonResponse
    {
        $jurnal = JurnalWali::where('STATUS_JURNAL_WALI', '!=', 'Dihapus')
            ->with(['validator', 'detailJurnal'])
            ->findOrFail($id_jurnal_wali);

        $user = Auth::user();
        $isOwner = $jurnal->NIP_KARYAWAN === $user->NIP_KARYAWAN;
        
        // Get menus using the method directly (not $user->menus)
        $menus = $user->getAccessibleMenus();
        
        // Visibility rules:
        // - Owner: always allow
        // - Operator (has validate/reject): always allow
        // - Kepala Sekolah (has only sign): allow only if validated/signed
        // - Others: deny
        if ($isOwner) {
            // Owner can always view their own
        } else {
            $hasValidateReject = collect($menus)->contains(fn($m) => 
                in_array($m->nama_menu, ['jurnal_wali_validate', 'jurnal_wali_reject']));
            $hasSign = collect($menus)->contains(fn($m) => 
                $m->nama_menu === 'jurnal_wali_sign');
            
            if ($hasValidateReject) {
                // Operator can see all
            } elseif ($hasSign && !$hasValidateReject) {
                // Kepala Sekolah: only see validated/signed
                $status = $jurnal->STATUS_JURNAL_WALI;
                if (
                    $status !== 'Sudah Ditandatangani'
                    && $status !== 'Sudah Divalidasi'
                    && !Str::startsWith($status, 'Sudah Divalidasi#')
                ) {
                    return ApiResponse::error('Jurnal belum divalidasi', 403);
                }
            } else {
                return ApiResponse::error('Unauthorized', 403);
            }
        }

        return ApiResponse::success(
            new JurnalWaliResource($jurnal),
            'Data jurnal wali berhasil diambil'
        );
    }

    /**
     * Update the specified jurnal wali in database.
     */
    /**
     * Update the specified jurnal wali in database.
     */
    public function update(UpdateJurnalWaliRequest $request, int $id_jurnal_wali): JsonResponse
    {
        $user = Auth::user();
        $menus = $user->getAccessibleMenus();
        
        // Check if user has permission to update jurnal_wali (only Guru and Operator)
        $hasUpdatePermission = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'jurnal_wali_update');
        
        if (!$hasUpdatePermission) {
            return ApiResponse::error('Anda tidak memiliki izin untuk mengubah Jurnal Wali. Hanya Guru dan Operator yang dapat mengubah Jurnal Wali.', 403);
        }

        $jurnal = JurnalWali::where('STATUS_JURNAL_WALI', '!=', 'Dihapus')
            ->findOrFail($id_jurnal_wali);

        // Check if user owns this jurnal
        if ($jurnal->NIP_KARYAWAN !== $user->NIP_KARYAWAN) {
            return ApiResponse::error('Unauthorized', 403);
        }

        // Prevent editing if already validated
        if (
            $jurnal->STATUS_JURNAL_WALI === 'Sudah Divalidasi'
            || Str::startsWith($jurnal->STATUS_JURNAL_WALI, 'Sudah Divalidasi#')
        ) {
            return ApiResponse::error('Tidak dapat mengubah jurnal yang sudah divalidasi', 403);
        }

        $validatedData = $request->validated();
        $detailJurnal = $validatedData['detailJurnal'] ?? null;
        unset($validatedData['detailJurnal']);

        $jurnal->update([
            'KETUGASAN_WALI' => $validatedData['ketugasan_wali'] ?? $jurnal->KETUGASAN_WALI,
            'MINGGU_WALI' => $validatedData['minggu_wali'] ?? $jurnal->MINGGU_WALI,
        ]);

        if ($detailJurnal !== null) {
            $jurnal->detailJurnal()->delete();
            foreach ($detailJurnal as $detail) {
                $jurnal->detailJurnal()->create([
                    'DT_TGL_JURNAL_WALI' => $detail['dt_tgl_jurnal_wali'] ?? null,
                    'DT_PROGRAM_WALI' => $detail['dt_program_wali'] ?? null,
                    'DT_KEGIATAN_WALI' => $detail['dt_kegiatan_wali'] ?? null,
                    'DT_INDIKATOR_WALI' => $detail['dt_indikator_wali'] ?? null,
                    'DT_SASARAN_WALI' => $detail['dt_sasaran_wali'] ?? null,
                    'DT_TARGET_WALI' => $detail['dt_target_wali'] ?? null,
                    'DT_KENDALA_WALI' => $detail['dt_kendala_wali'] ?? null,
                    'DT_SARAN_WALI' => $detail['dt_saran_wali'] ?? null,
                    'DT_SOLUSI_WALI' => $detail['dt_solusi_wali'] ?? null,
                    'DT_KET_WALI' => $detail['dt_ket_wali'] ?? null,
                ]);
            }
        }

        $jurnal->load(['validator', 'detailJurnal']);

        return ApiResponse::success(
            new JurnalWaliResource($jurnal),
            'Jurnal wali berhasil diperbarui'
        );
    }

    /**
     * Remove the specified jurnal wali from database.
     */
    public function destroy(int $id_jurnal_wali): JsonResponse
    {
        $jurnal = JurnalWali::findOrFail($id_jurnal_wali);

        // Can only delete if status is Menunggu or Ditolak
        if (
            $jurnal->STATUS_JURNAL_WALI !== 'Menunggu'
            && $jurnal->STATUS_JURNAL_WALI !== 'Ditolak'
            && !Str::startsWith($jurnal->STATUS_JURNAL_WALI, 'Ditolak#')
        ) {
            return ApiResponse::error('Jurnal hanya dapat dihapus jika statusnya masih Menunggu atau Ditolak', 403);
        }

        $jurnal->update([
            'STATUS_JURNAL_WALI' => 'Dihapus',
        ]);

        return ApiResponse::success(null, 'Jurnal wali berhasil dihapus');
    }

    public function validateJurnal(ValidateJurnalWaliRequest $request, $id_jurnal_wali): JsonResponse
    {
        try {
            $jurnal = JurnalWali::find($id_jurnal_wali);

            if (!$jurnal) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            if ($jurnal->STATUS_JURNAL_WALI !== 'Menunggu') {
                return ApiResponse::error('Jurnal dengan status ini tidak dapat divalidasi', 403);
            }

            $validatedData = $request->validated();
            $nip = Auth::user()->NIP_KARYAWAN;

            $status = 'Sudah Divalidasi';
            if (!empty($validatedData['catatan_validasi'])) {
                $status .= '#' . $validatedData['catatan_validasi'];
            }

            $jurnal->update([
                'STATUS_JURNAL_WALI' => $status,
                'NIP_VALIDATOR_WALI' => $nip,
            ]);

            $jurnal->load(['validator', 'detailJurnal']);

            return ApiResponse::success(
                new JurnalWaliResource($jurnal),
                'Jurnal Wali berhasil divalidasi'
            );

        } catch (\Exception $e) {
            return ApiResponse::error('Gagal memvalidasi data: ' . $e->getMessage(), 500);
        }
    }

    public function rejectJurnal(RejectJurnalWaliRequest $request, $id_jurnal_wali): JsonResponse
    {
        try {
            $jurnal = JurnalWali::find($id_jurnal_wali);

            if (!$jurnal) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            if ($jurnal->STATUS_JURNAL_WALI !== 'Menunggu') {
                return ApiResponse::error('Jurnal dengan status ini tidak dapat ditolak', 403);
            }

            $validatedData = $request->validated();
            $nip = Auth::user()->NIP_KARYAWAN;

            $status = 'Ditolak';
            if (!empty($validatedData['catatan_validasi'])) {
                $status .= '#' . $validatedData['catatan_validasi'];
            }

            $jurnal->update([
                'STATUS_JURNAL_WALI' => $status,
                'NIP_VALIDATOR_WALI' => $nip,
            ]);

            $jurnal->load(['validator', 'detailJurnal']);

            return ApiResponse::success(
                new JurnalWaliResource($jurnal),
                'Jurnal Wali berhasil ditolak'
            );

        } catch (\Exception $e) {
            return ApiResponse::error('Gagal menolak data: ' . $e->getMessage(), 500);
        }
    }

    public function signJurnal(SignJurnalWaliRequest $request, $id_jurnal_wali): JsonResponse
    {
        try {
            $jurnal = JurnalWali::find($id_jurnal_wali);

            if (!$jurnal) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            if (
                $jurnal->STATUS_JURNAL_WALI !== 'Sudah Divalidasi'
                && !Str::startsWith($jurnal->STATUS_JURNAL_WALI, 'Sudah Divalidasi#')
            ) {
                return ApiResponse::error('Jurnal harus sudah divalidasi sebelum ditandatangani', 403);
            }

            $jurnal->update([
                'STATUS_JURNAL_WALI' => 'Sudah Ditandatangani',
            ]);

            $jurnal->load(['validator', 'detailJurnal']);

            return ApiResponse::success(
                new JurnalWaliResource($jurnal),
                'Jurnal Wali berhasil ditandatangani'
            );

        } catch (\Exception $e) {
            return ApiResponse::error('Gagal menandatangani data: ' . $e->getMessage(), 500);
        }
    }
}
