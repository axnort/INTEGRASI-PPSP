<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreEvaluasiMandiriRequest;
use App\Http\Requests\UpdateEvaluasiMandiriRequest;
use App\Http\Requests\ValidateEvaluasiMandiriRequest;
use App\Http\Requests\RejectEvaluasiMandiriRequest;
use App\Http\Requests\SignEvaluasiMandiriRequest;
use App\Http\Resources\EvaluasiMandiriResource;
use App\Models\EvaluasiMandiri;
use App\Models\DtEvaluasiMandiri;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class EvaluasiMandiriController extends Controller
{
    /**
     * Display a listing of the evaluasi mandiri.
     */
    public function index(Request $request): JsonResponse
    {
        $user = Auth::user();
        $nip = $user->NIP_KARYAWAN;

        \Log::info('EvaluasiMandiri Index - User NIP: ' . $nip);

        $query = EvaluasiMandiri::where('STATUS_EVAL_MANDIRI', '!=', 'Dihapus')
            ->with(['validator', 'detailEvaluasi', 'detailEvaluasi.kompetensi', 'karyawan']);
        
        // Get menus using the method directly (not $user->menus)
        $menus = $user->getAccessibleMenus();
        
        // Visibility rules based on user role:
        // - Karyawan (no workflow permissions): See only their own
        // - Operator (has validate/reject): See all
        // - Kepala Sekolah (has only sign): See only validated/signed
        $hasValidateReject = collect($menus)->contains(fn($m) => 
            in_array($m->nama_menu, ['evaluasi_mandiri_validate', 'evaluasi_mandiri_reject']));
        $hasSign = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'evaluasi_mandiri_sign');
        
        if ($hasValidateReject) {
            // Operator: see all
        } elseif ($hasSign && !$hasValidateReject) {
            // Kepala Sekolah: see only validated/signed
            $query = $query->where(function ($q) {
                $q->where('STATUS_EVAL_MANDIRI', 'like', 'Sudah Divalidasi%')
                  ->orWhere('STATUS_EVAL_MANDIRI', 'like', 'Sudah Ditandatangani%');
            });
        } else {
            // Karyawan: see only their own
            $query = $query->where('NIP_KARYAWAN', $nip);
        }

        $evaluasi = $query->orderBy('TGL_EVALUASI_MANDIRI', 'desc')
            ->paginate(10);

        \Log::info('EvaluasiMandiri Query Result: ' . $evaluasi->total() . ' records found');

        $data = EvaluasiMandiriResource::collection($evaluasi);

        return ApiResponse::success([
            'items' => $data,
            'pagination' => [
                'currentPage' => $evaluasi->currentPage(),
                'lastPage' => $evaluasi->lastPage(),
                'perPage' => $evaluasi->perPage(),
                'total' => $evaluasi->total(),
                'nextPageUrl' => $evaluasi->nextPageUrl(),
                'prevPageUrl' => $evaluasi->previousPageUrl(),
            ]
        ], 'Data evaluasi mandiri berhasil diambil');
    }

    /**
     * Store a newly created evaluasi mandiri in database.
     */
    public function store(StoreEvaluasiMandiriRequest $request): JsonResponse
    {
        $user = Auth::user();
        $menus = $user->getAccessibleMenus();
        
        // Check if user has permission to create evaluasi_mandiri
        $hasCreatePermission = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'evaluasi_mandiri_create');
        
        if (!$hasCreatePermission) {
            return ApiResponse::error('Anda tidak memiliki izin untuk membuat Evaluasi Mandiri', 403);
        }

        $nip = $user->NIP_KARYAWAN;

        $evaluasi = EvaluasiMandiri::create([
            'NIP_KARYAWAN' => $nip,
            'TGL_EVALUASI_MANDIRI' => now()->toDateString(),
            'STATUS_EVAL_MANDIRI' => 'Menunggu',
        ]);

        // Create detail records
        if ($request->has('detailEvaluasi')) {
            foreach ($request->detailEvaluasi as $detail) {
                $evaluasi->detailEvaluasi()->create([
                    'ID_MST_EVALUASI_MANDIRI' => $detail['id_mst_evaluasi_mandiri'],
                    'NILAI_EVALUASI_MANDIRI'  => $detail['nilai_evaluasi_mandiri'],
                    'CATATAN_KHUSUS_EVALUASI' => $detail['catatan_khusus_evaluasi'] ?? null,
                    'REKOMENDASI_EVALUASI'    => $detail['rekomendasi_evaluasi'] ?? null,
                    'TINDAKLANJUT_EVALUASI'   => $detail['tindaklanjut_evaluasi'] ?? null,
                    'KETERANGAN_EVALUASI'     => $detail['keterangan_evaluasi'] ?? null,
                ]);
            }
        }

        $evaluasi->load(['validator', 'detailEvaluasi', 'detailEvaluasi.kompetensi']);

        return ApiResponse::success(
            new EvaluasiMandiriResource($evaluasi),
            'Evaluasi mandiri berhasil disimpan',
            201
        );
    }

    /**
     * Display the specified evaluasi mandiri.
     */
    public function show(int $id_tr_evaluasi_mandiri): JsonResponse
    {
        $evaluasi = EvaluasiMandiri::where('STATUS_EVAL_MANDIRI', '!=', 'Dihapus')
            ->with(['validator', 'detailEvaluasi', 'detailEvaluasi.kompetensi'])
            ->findOrFail($id_tr_evaluasi_mandiri);

        $user = Auth::user();
        $isOwner = $evaluasi->NIP_KARYAWAN === $user->NIP_KARYAWAN;
        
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
                in_array($m->nama_menu, ['evaluasi_mandiri_validate', 'evaluasi_mandiri_reject']));
            $hasSign = collect($menus)->contains(fn($m) => 
                $m->nama_menu === 'evaluasi_mandiri_sign');
            
            if ($hasValidateReject) {
                // Operator can see all
            } elseif ($hasSign && !$hasValidateReject) {
                // Kepala Sekolah: only see validated/signed
                $statusBase = explode('#', $evaluasi->STATUS_EVAL_MANDIRI)[0];
                if (!in_array($statusBase, ['Sudah Divalidasi', 'Sudah Ditandatangani'])) {
                    return ApiResponse::error('Evaluasi belum divalidasi', 403);
                }
            } else {
                return ApiResponse::error('Unauthorized', 403);
            }
        }

        return ApiResponse::success(
            new EvaluasiMandiriResource($evaluasi),
            'Data evaluasi mandiri berhasil diambil'
        );
    }

    /**
     * Update the specified evaluasi mandiri in database.
     */
    public function update(UpdateEvaluasiMandiriRequest $request, int $id_tr_evaluasi_mandiri): JsonResponse
    {
        $user = Auth::user();
        $menus = $user->getAccessibleMenus();
        
        // Check if user has permission to update evaluasi_mandiri
        $hasUpdatePermission = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'evaluasi_mandiri_update');
        
        if (!$hasUpdatePermission) {
            return ApiResponse::error('Anda tidak memiliki izin untuk mengubah Evaluasi Mandiri', 403);
        }

        $evaluasi = EvaluasiMandiri::where('STATUS_EVAL_MANDIRI', '!=', 'Dihapus')
            ->findOrFail($id_tr_evaluasi_mandiri);

        // Check if user owns this evaluasi
        if ($evaluasi->NIP_KARYAWAN !== $user->NIP_KARYAWAN) {
            return ApiResponse::error('Unauthorized', 403);
        }

        // Prevent editing if already validated
        if (str_starts_with($evaluasi->STATUS_EVAL_MANDIRI, 'Sudah Divalidasi')) {
            return ApiResponse::error('Tidak dapat mengubah evaluasi yang sudah divalidasi', 403);
        }

        if ($request->has('detailEvaluasi')) {
            foreach ($request->detailEvaluasi as $detail) {
                $updateData = [];
                if (array_key_exists('nilai_evaluasi_mandiri', $detail)) {
                    $updateData['NILAI_EVALUASI_MANDIRI'] = $detail['nilai_evaluasi_mandiri'];
                }
                if (array_key_exists('catatan_khusus_evaluasi', $detail)) {
                    $updateData['CATATAN_KHUSUS_EVALUASI'] = $detail['catatan_khusus_evaluasi'];
                }
                if (array_key_exists('rekomendasi_evaluasi', $detail)) {
                    $updateData['REKOMENDASI_EVALUASI'] = $detail['rekomendasi_evaluasi'];
                }
                if (array_key_exists('tindaklanjut_evaluasi', $detail)) {
                    $updateData['TINDAKLANJUT_EVALUASI'] = $detail['tindaklanjut_evaluasi'];
                }
                if (array_key_exists('keterangan_evaluasi', $detail)) {
                    $updateData['KETERANGAN_EVALUASI'] = $detail['keterangan_evaluasi'];
                }

                if (!empty($updateData)) {
                    $evaluasi->detailEvaluasi()
                        ->where('ID_MST_EVALUASI_MANDIRI', $detail['id_mst_evaluasi_mandiri'])
                        ->update($updateData);
                }
            }
        }

        $evaluasi->load(['validator', 'detailEvaluasi', 'detailEvaluasi.kompetensi']);

        return ApiResponse::success(
            new EvaluasiMandiriResource($evaluasi),
            'Evaluasi mandiri berhasil diperbarui'
        );
    }

    /**
     * Remove the specified evaluasi mandiri from database.
     */
    public function destroy(int $id_tr_evaluasi_mandiri): JsonResponse
    {
        $evaluasi = EvaluasiMandiri::findOrFail($id_tr_evaluasi_mandiri);

        // Can only delete if status is Menunggu or Ditolak
        $statusBase = explode('#', $evaluasi->STATUS_EVAL_MANDIRI)[0];
        if (!in_array($statusBase, ['Menunggu', 'Ditolak'])) {
            return ApiResponse::error('Evaluasi hanya dapat dihapus jika statusnya masih Menunggu atau Ditolak', 403);
        }

        $evaluasi->update([
            'STATUS_EVAL_MANDIRI' => 'Dihapus',
        ]);

        return ApiResponse::success(null, 'Evaluasi mandiri berhasil dihapus');
    }

    /**
     * Validate the specified evaluasi mandiri.
     */
    public function validateEval(ValidateEvaluasiMandiriRequest $request, int $id_tr_evaluasi_mandiri): JsonResponse
    {
        $evaluasi = EvaluasiMandiri::with(['karyawan', 'detailEvaluasi', 'detailEvaluasi.kompetensi'])
            ->where('STATUS_EVAL_MANDIRI', '!=', 'Dihapus')
            ->findOrFail($id_tr_evaluasi_mandiri);

        $user = Auth::user();

        $status = 'Sudah Divalidasi';
        if (!empty($request->catatan_validasi)) {
            $status .= '#' . $request->catatan_validasi;
        }

        $evaluasi->update([
            'STATUS_EVAL_MANDIRI' => $status,
            'NIP_VALIDATOR_EVALUASI_MANDIRI' => $user->NIP_KARYAWAN,
        ]);

        return ApiResponse::success(
            new EvaluasiMandiriResource($evaluasi),
            'Evaluasi mandiri berhasil divalidasi'
        );
    }

    /**
     * Reject the specified evaluasi mandiri.
     */
    public function rejectEval(RejectEvaluasiMandiriRequest $request, int $id_tr_evaluasi_mandiri): JsonResponse
    {
        $evaluasi = EvaluasiMandiri::with(['karyawan', 'detailEvaluasi', 'detailEvaluasi.kompetensi'])
            ->where('STATUS_EVAL_MANDIRI', '!=', 'Dihapus')
            ->findOrFail($id_tr_evaluasi_mandiri);

        $user = Auth::user();

        $status = 'Ditolak';
        if (!empty($request->catatan_validasi)) {
            $status .= '#' . $request->catatan_validasi;
        }

        $evaluasi->update([
            'STATUS_EVAL_MANDIRI' => $status,
            'NIP_VALIDATOR_EVALUASI_MANDIRI' => $user->NIP_KARYAWAN,
        ]);

        return ApiResponse::success(
            new EvaluasiMandiriResource($evaluasi),
            'Evaluasi mandiri berhasil ditolak'
        );
    }

    /**
     * Sign the specified evaluasi mandiri.
     */
    public function signEval(SignEvaluasiMandiriRequest $request, int $id_tr_evaluasi_mandiri): JsonResponse
    {
        $evaluasi = EvaluasiMandiri::with(['karyawan', 'detailEvaluasi', 'detailEvaluasi.kompetensi'])
            ->where('STATUS_EVAL_MANDIRI', '!=', 'Dihapus')
            ->findOrFail($id_tr_evaluasi_mandiri);

        $evaluasi->update([
            'STATUS_EVAL_MANDIRI' => 'Sudah Ditandatangani',
        ]);

        return ApiResponse::success(
            new EvaluasiMandiriResource($evaluasi),
            'Evaluasi mandiri berhasil ditandatangani'
        );
    }
}
