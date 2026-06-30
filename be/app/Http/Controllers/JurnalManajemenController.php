<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreJurnalManajemenRequest;
use App\Http\Requests\UpdateJurnalManajemenRequest;
use App\Http\Requests\ValidateJurnalManajemenRequest;
use App\Http\Requests\RejectJurnalManajemenRequest;
use App\Http\Requests\SignJurnalManajemenRequest;
use App\Http\Resources\JurnalManajemenCollection;
use App\Http\Resources\JurnalManajemenResource;
use App\Models\DtJurnalManajemen;
use App\Models\JurnalManajemen;
use App\Responses\ApiResponse;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Auth;

class JurnalManajemenController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = $request->query('per_page');
            $filter = $request->query('filter', '');
            $statusFilter = $request->query('status_jurnal_manajemen', '');
            $user = Auth::user();
            $nip = $user->NIP_KARYAWAN;

            \Log::info('JurnalManajemen::index called', [
                'user_nip' => $nip,
                'user_name' => $user->NAMA_KARYAWAN,
                'menus_count' => $user->menus ? count($user->menus) : 0,
                'menus' => $user->menus ? $user->menus->pluck('nama_menu')->toArray() : []
            ]);

            $query = JurnalManajemen::where('STATUS_JURNAL_MANAJEMEN', '!=', 'Dihapus')
                ->where('KETUGASAN_MANAJEMEN', 'like', '%' . $filter . '%')
                ->with(['penulis', 'validator', 'detailJurnal']);
            
            // Get menus using the method directly (not $user->menus which is only in Resource)
            $menus = $user->getAccessibleMenus();
            
            // Visibility rules based on user role:
            // - Karyawan (no workflow permissions): See only their own
            // - Operator (has validate/reject): See all
            // - Kepala Sekolah (has only sign): See only validated/signed
            $hasValidateReject = collect($menus)->contains(fn($m) => 
                in_array($m->nama_menu, ['jurnal_manajemen_validate', 'jurnal_manajemen_reject']));
            $hasSign = collect($menus)->contains(fn($m) => 
                $m->nama_menu === 'jurnal_manajemen_sign');
            
            \Log::info('JurnalManajemen::index filters', [
                'hasValidateReject' => $hasValidateReject,
                'hasSign' => $hasSign
            ]);
            
            if ($hasValidateReject) {
                // Operator: see all
                \Log::info('JurnalManajemen::index - Operator role, showing ALL');
            } elseif ($hasSign && !$hasValidateReject) {
                // Kepala Sekolah: see only validated/signed
                $query = $query->where(function ($q) {
                    $q->where('STATUS_JURNAL_MANAJEMEN', 'Sudah Ditandatangani')
                        ->orWhere('STATUS_JURNAL_MANAJEMEN', 'Sudah Divalidasi')
                        ->orWhere('STATUS_JURNAL_MANAJEMEN', 'like', 'Sudah Divalidasi#%');
                });
                \Log::info('JurnalManajemen::index - Kepala Sekolah role, filtering by status');
            } else {
                // Karyawan: see only their own
                $query = $query->where('NIP_KARYAWAN', $nip);
                \Log::info('JurnalManajemen::index - Karyawan role, showing own jurnals only');
            }

            // Apply status filter
            if ($statusFilter && $statusFilter !== 'Semua Status') {
                $query = $query->where(function ($q) use ($statusFilter) {
                    $q->where('STATUS_JURNAL_MANAJEMEN', $statusFilter)
                        ->orWhere('STATUS_JURNAL_MANAJEMEN', 'like', $statusFilter . '#%');
                });
            }

            $query = $query->orderBy('ID_JURNAL_MANAJEMEN', 'desc');

            if ($perPage) {
                $paginated = $query->paginate($perPage);
                $data = new JurnalManajemenCollection($paginated);
                $paginationData = [
                    'currentPage' => $paginated->currentPage(),
                    'lastPage' => $paginated->lastPage(),
                    'perPage' => $paginated->perPage(),
                    'total' => $paginated->total(),
                    'nextPageUrl' => $paginated->nextPageUrl(),
                    'prevPageUrl' => $paginated->previousPageUrl(),
                ];
            } else {
                $data = new JurnalManajemenCollection($query->get());
                $paginationData = null;
            }

            if ($data->isEmpty()) {
                return ApiResponse::success([], 'Data tidak ditemukan');
            }

            return ApiResponse::success([
                'items' => $data,
                'pagination' => $paginationData
            ], 'Data berhasil diambil');

        } catch (Exception $e) {
            return ApiResponse::error('Gagal mengambil data: ' . $e->getMessage(), 500);
        }
    }

    public function store(StoreJurnalManajemenRequest $request): JsonResponse
    {
        try {
            $validatedData = $request->validated();
            $nip = Auth::user()->NIP_KARYAWAN;

            // Create header jurnal manajemen
            $jurnalManajemen = JurnalManajemen::create([
                'NIP_KARYAWAN' => $nip,
                'KETUGASAN_MANAJEMEN' => $validatedData['ketugasan_manajemen'],
                'MINGGU_MANAJEMEN' => $validatedData['minggu_manajemen'],
                'TGL_PENYERAHAN_MANAJEMEN' => now()->toDateString(),
                'STATUS_JURNAL_MANAJEMEN' => 'Menunggu',
            ]);

            // Create detail jurnal manajemen
            foreach ($validatedData['detailJurnal'] as $detail) {
                DtJurnalManajemen::create([
                    'ID_JURNAL_MANAJEMEN' => $jurnalManajemen->ID_JURNAL_MANAJEMEN,
                    'DT_TGL_JURNAL_MANAJEMEN' => $detail['dt_tgl_jurnal_manajemen'] ?? null,
                    'DT_PROGRAM_MANAJEMEN' => $detail['dt_program_manajemen'] ?? null,
                    'DT_KEGIATAN_MANAJEMEN' => $detail['dt_kegiatan_manajemen'] ?? null,
                    'DT_INDIKATOR_MANAJEMEN' => $detail['dt_indikator_manajemen'] ?? null,
                    'DT_SASARAN_MANAJEMEN' => $detail['dt_sasaran_manajemen'] ?? null,
                    'DT_TARGET_MANAJEMEN' => $detail['dt_target_manajemen'] ?? null,
                    'DT_KENDALA_MANAJEMEN' => $detail['dt_kendala_manajemen'] ?? null,
                    'DT_SARAN_MANAJEMEN' => $detail['dt_saran_manajemen'] ?? null,
                    'DT_SOLUSI_MANAJEMEN' => $detail['dt_solusi_manajemen'] ?? null,
                    'DT_KET_MANAJEMEN' => $detail['dt_ket_manajemen'] ?? null,
                ]);
            }

            $jurnalManajemen->load(['penulis', 'detailJurnal']);

            return ApiResponse::success(
                new JurnalManajemenResource($jurnalManajemen),
                'Jurnal Manajemen berhasil disimpan'
            );

        } catch (Exception $e) {
            return ApiResponse::error('Gagal menyimpan data: ' . $e->getMessage(), 500);
        }
    }

    public function show($id_jurnal_manajemen): JsonResponse
    {
        try {
            $jurnalManajemen = JurnalManajemen::where('STATUS_JURNAL_MANAJEMEN', '!=', 'Dihapus')
                ->with(['penulis', 'validator', 'detailJurnal'])
                ->find($id_jurnal_manajemen);

            if (!$jurnalManajemen) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            
            $user = Auth::user();
            $isOwner = $jurnalManajemen->NIP_KARYAWAN === $user->NIP_KARYAWAN;
            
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
                    in_array($m->nama_menu, ['jurnal_manajemen_validate', 'jurnal_manajemen_reject']));
                $hasSign = collect($menus)->contains(fn($m) => 
                    $m->nama_menu === 'jurnal_manajemen_sign');
                
                if ($hasValidateReject) {
                    // Operator can see all
                } elseif ($hasSign && !$hasValidateReject) {
                    // Kepala Sekolah: only see validated/signed
                    $status = $jurnalManajemen->STATUS_JURNAL_MANAJEMEN;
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
                new JurnalManajemenResource($jurnalManajemen),
                'Data berhasil diambil'
            );

        } catch (Exception $e) {
            return ApiResponse::error('Gagal mengambil data: ' . $e->getMessage(), 500);
        }
    }

    public function update(UpdateJurnalManajemenRequest $request, $id_jurnal_manajemen): JsonResponse
    {
        try {
            $jurnalManajemen = JurnalManajemen::where('STATUS_JURNAL_MANAJEMEN', '!=', 'Dihapus')
                ->find($id_jurnal_manajemen);

            if (!$jurnalManajemen) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            // Check if jurnal is already validated
            if (
                $jurnalManajemen->STATUS_JURNAL_MANAJEMEN === 'Sudah Divalidasi'
                || Str::startsWith($jurnalManajemen->STATUS_JURNAL_MANAJEMEN, 'Sudah Divalidasi#')
            ) {
                return ApiResponse::error('Jurnal yang sudah divalidasi tidak dapat diedit', 403);
            }

            $validatedData = $request->validated();

            // Update header jurnal
            if (isset($validatedData['ketugasan_manajemen'])) {
                $jurnalManajemen->KETUGASAN_MANAJEMEN = $validatedData['ketugasan_manajemen'];
            }
            if (isset($validatedData['minggu_manajemen'])) {
                $jurnalManajemen->MINGGU_MANAJEMEN = $validatedData['minggu_manajemen'];
            }
            $jurnalManajemen->save();

            // Update/replace detail jurnal if provided
            if (isset($validatedData['detailJurnal'])) {
                DtJurnalManajemen::where('ID_JURNAL_MANAJEMEN', $id_jurnal_manajemen)->delete();
                
                foreach ($validatedData['detailJurnal'] as $detail) {
                    DtJurnalManajemen::create([
                        'ID_JURNAL_MANAJEMEN' => $id_jurnal_manajemen,
                        'DT_TGL_JURNAL_MANAJEMEN' => $detail['dt_tgl_jurnal_manajemen'] ?? null,
                        'DT_PROGRAM_MANAJEMEN' => $detail['dt_program_manajemen'] ?? null,
                        'DT_KEGIATAN_MANAJEMEN' => $detail['dt_kegiatan_manajemen'] ?? null,
                        'DT_INDIKATOR_MANAJEMEN' => $detail['dt_indikator_manajemen'] ?? null,
                        'DT_SASARAN_MANAJEMEN' => $detail['dt_sasaran_manajemen'] ?? null,
                        'DT_TARGET_MANAJEMEN' => $detail['dt_target_manajemen'] ?? null,
                        'DT_KENDALA_MANAJEMEN' => $detail['dt_kendala_manajemen'] ?? null,
                        'DT_SARAN_MANAJEMEN' => $detail['dt_saran_manajemen'] ?? null,
                        'DT_SOLUSI_MANAJEMEN' => $detail['dt_solusi_manajemen'] ?? null,
                        'DT_KET_MANAJEMEN' => $detail['dt_ket_manajemen'] ?? null,
                    ]);
                }
            }

            $jurnalManajemen->load(['penulis', 'detailJurnal']);

            return ApiResponse::success(
                new JurnalManajemenResource($jurnalManajemen),
                'Jurnal Manajemen berhasil diperbarui'
            );

        } catch (Exception $e) {
            return ApiResponse::error('Gagal memperbarui data: ' . $e->getMessage(), 500);
        }
    }

    public function destroy($id_jurnal_manajemen): JsonResponse
    {
        try {
            $jurnalManajemen = JurnalManajemen::find($id_jurnal_manajemen);

            if (!$jurnalManajemen) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            // Can only delete if status is Menunggu or Ditolak
            if (
                $jurnalManajemen->STATUS_JURNAL_MANAJEMEN !== 'Menunggu'
                && $jurnalManajemen->STATUS_JURNAL_MANAJEMEN !== 'Ditolak'
                && !Str::startsWith($jurnalManajemen->STATUS_JURNAL_MANAJEMEN, 'Ditolak#')
            ) {
                return ApiResponse::error('Jurnal hanya dapat dihapus jika statusnya masih Menunggu atau Ditolak', 403);
            }

            $jurnalManajemen->update([
                'STATUS_JURNAL_MANAJEMEN' => 'Dihapus',
            ]);

            return ApiResponse::success(null, 'Jurnal Manajemen berhasil dihapus');

        } catch (Exception $e) {
            return ApiResponse::error('Gagal menghapus data: ' . $e->getMessage(), 500);
        }
    }

    public function validateJurnal(ValidateJurnalManajemenRequest $request, $id_jurnal_manajemen): JsonResponse
    {
        try {
            $jurnalManajemen = JurnalManajemen::find($id_jurnal_manajemen);

            if (!$jurnalManajemen) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            // Check if jurnal is still in waiting status
            if ($jurnalManajemen->STATUS_JURNAL_MANAJEMEN !== 'Menunggu') {
                return ApiResponse::error('Jurnal dengan status ini tidak dapat divalidasi', 403);
            }

            $validatedData = $request->validated();
            $nip = Auth::user()->NIP_KARYAWAN;

            $status = 'Sudah Divalidasi';
            if (!empty($validatedData['catatan_validasi'])) {
                $status .= '#' . $validatedData['catatan_validasi'];
            }

            // Update jurnal status to validated
            $jurnalManajemen->update([
                'STATUS_JURNAL_MANAJEMEN' => $status,
                'NIP_VALIDATOR_MANAJEMEN' => $nip,
            ]);

            $jurnalManajemen->load(['penulis', 'validator', 'detailJurnal']);

            return ApiResponse::success(
                new JurnalManajemenResource($jurnalManajemen),
                'Jurnal Manajemen berhasil divalidasi'
            );

        } catch (Exception $e) {
            return ApiResponse::error('Gagal memvalidasi data: ' . $e->getMessage(), 500);
        }
    }

    public function rejectJurnal(RejectJurnalManajemenRequest $request, $id_jurnal_manajemen): JsonResponse
    {
        try {
            $jurnalManajemen = JurnalManajemen::find($id_jurnal_manajemen);

            if (!$jurnalManajemen) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            // Check if jurnal is still in waiting status
            if ($jurnalManajemen->STATUS_JURNAL_MANAJEMEN !== 'Menunggu') {
                return ApiResponse::error('Jurnal dengan status ini tidak dapat ditolak', 403);
            }

            $validatedData = $request->validated();
            $nip = Auth::user()->NIP_KARYAWAN;

            $status = 'Ditolak';
            if (!empty($validatedData['catatan_validasi'])) {
                $status .= '#' . $validatedData['catatan_validasi'];
            }

            // Update jurnal status to rejected
            $jurnalManajemen->update([
                'STATUS_JURNAL_MANAJEMEN' => $status,
                'NIP_VALIDATOR_MANAJEMEN' => $nip,
            ]);

            $jurnalManajemen->load(['penulis', 'validator', 'detailJurnal']);

            return ApiResponse::success(
                new JurnalManajemenResource($jurnalManajemen),
                'Jurnal Manajemen berhasil ditolak'
            );

        } catch (Exception $e) {
            return ApiResponse::error('Gagal menolak data: ' . $e->getMessage(), 500);
        }
    }

    public function signJurnal(SignJurnalManajemenRequest $request, $id_jurnal_manajemen): JsonResponse
    {
        try {
            $jurnalManajemen = JurnalManajemen::find($id_jurnal_manajemen);

            if (!$jurnalManajemen) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            // Check if jurnal is already validated
            if (
                $jurnalManajemen->STATUS_JURNAL_MANAJEMEN !== 'Sudah Divalidasi'
                && !Str::startsWith($jurnalManajemen->STATUS_JURNAL_MANAJEMEN, 'Sudah Divalidasi#')
            ) {
                return ApiResponse::error('Jurnal harus sudah divalidasi sebelum ditandatangani', 403);
            }

            // Update jurnal status to signed
            $jurnalManajemen->update([
                'STATUS_JURNAL_MANAJEMEN' => 'Sudah Ditandatangani',
            ]);

            $jurnalManajemen->load(['penulis', 'validator', 'detailJurnal']);

            return ApiResponse::success(
                new JurnalManajemenResource($jurnalManajemen),
                'Jurnal Manajemen berhasil ditandatangani'
            );

        } catch (Exception $e) {
            return ApiResponse::error('Gagal menandatangani data: ' . $e->getMessage(), 500);
        }
    }
}
