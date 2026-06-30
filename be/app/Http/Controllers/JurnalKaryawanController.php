<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreJurnalKaryawanRequest;
use App\Http\Requests\UpdateJurnalKaryawanRequest;
use App\Http\Requests\ValidateJurnalKaryawanRequest;
use App\Http\Requests\RejectJurnalKaryawanRequest;
use App\Http\Requests\SignJurnalKaryawanRequest;
use App\Http\Resources\JurnalKaryawanCollection;
use App\Http\Resources\JurnalKaryawanResource;
use App\Models\DtJurnalKaryawan;
use App\Models\JurnalKaryawan;
use App\Responses\ApiResponse;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class JurnalKaryawanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = $request->query('per_page');
            $filter = $request->query('filter', '');
            $user = Auth::user();
            $nip = $user->NIP_KARYAWAN;

            $query = JurnalKaryawan::where('STATUS_J_KARYAWAN', '!=', 'Dihapus')
                ->with(['karyawan', 'validator', 'detailJurnal']);

            // Apply search filter
            if ($filter !== '') {
                $query = $query->where(function ($q) use ($filter) {
                    $q->whereHas('karyawan', function ($subQ) use ($filter) {
                        $subQ->where('NIP_KARYAWAN', 'like', "%{$filter}%")
                             ->orWhere('NAMA_KARYAWAN', 'like', "%{$filter}%");
                    })
                    ->orWhere('KETUGASAN_KARYAWAN', 'like', "%{$filter}%");
                });
            }

            // Apply status filter
            if ($request->has('status_j_karyawan') && $request->input('status_j_karyawan') !== 'Semua Status') {
                $status = $request->input('status_j_karyawan');
                $query = $query->where('STATUS_J_KARYAWAN', 'like', "{$status}%");
            }

            // Get menus using the method directly
            $menus = $user->getAccessibleMenus();

            // Visibility rules based on user role:
            // - Karyawan (no workflow permissions): See only their own
            // - Operator (has validate/reject): See all
            // - Kepala Sekolah (has only sign): See only validated/signed
            $hasValidateReject = collect($menus)->contains(fn($m) =>
                in_array($m->nama_menu, ['jurnal_karyawan_validate', 'jurnal_karyawan_reject']));
            $hasSign = collect($menus)->contains(fn($m) =>
                $m->nama_menu === 'jurnal_karyawan_sign');

            if ($hasValidateReject) {
                // Operator: see all
            } elseif ($hasSign && !$hasValidateReject) {
                // Kepala Sekolah: see only validated/signed
                $query = $query->whereIn('STATUS_J_KARYAWAN', ['Sudah Divalidasi', 'Sudah Ditandatangani']);
            } else {
                // Karyawan: see only their own
                $query = $query->where('NIP_KARYAWAN', $nip);
            }

            $query = $query->orderBy('ID_TR_JURNAL_KARYAWAN', 'desc');

            $perPageValue = $perPage ? (int)$perPage : 10;
            $paginated = $query->paginate($perPageValue);
            $data = JurnalKaryawanResource::collection($paginated);
            $paginationData = [
                'currentPage' => $paginated->currentPage(),
                'lastPage' => $paginated->lastPage(),
                'perPage' => $paginated->perPage(),
                'total' => $paginated->total(),
                'nextPageUrl' => $paginated->nextPageUrl(),
                'prevPageUrl' => $paginated->previousPageUrl(),
            ];

            return ApiResponse::success([
                'items' => $data,
                'pagination' => $paginationData
            ], 'Data jurnal karyawan berhasil diambil');

        } catch (Exception $e) {
            return ApiResponse::error('Gagal mengambil data: ' . $e->getMessage(), 500);
        }
    }

    public function store(StoreJurnalKaryawanRequest $request): JsonResponse
    {
        try {
            $validatedData = $request->validated();
            $user = Auth::user();
            $nip = $user->NIP_KARYAWAN;

            // Check if this is a revision from rejected entry
            $fromId = $validatedData['from_id_tr_jurnal_karyawan'] ?? null;
            if ($fromId) {
                $jurnalAsli = JurnalKaryawan::find($fromId);
                if (!$jurnalAsli) {
                    return ApiResponse::error('Jurnal asli tidak ditemukan', 404);
                }
                
                // Verify it's the owner and jurnal is rejected
                if ($jurnalAsli->NIP_KARYAWAN !== $nip) {
                    return ApiResponse::error('Anda tidak memiliki akses ke jurnal tersebut', 403);
                }
                
                if (!str_starts_with($jurnalAsli->STATUS_J_KARYAWAN, 'Ditolak')) {
                    return ApiResponse::error('Hanya jurnal dengan status Ditolak yang dapat diperbaiki', 403);
                }
            }

            // Create header jurnal karyawan
            $jurnal = JurnalKaryawan::create([
                'NIP_KARYAWAN' => $nip,
                'KETUGASAN_KARYAWAN' => $validatedData['ketugasan_karyawan'],
                'MINGGU_KARYAWAN' => $validatedData['minggu_karyawan'],
                'TGL_PENYERAHAN_KARYAWAN' => now()->toDateString(),
                'STATUS_J_KARYAWAN' => 'Menunggu',
            ]);

            // Create detail jurnal karyawan
            foreach ($validatedData['detailJurnal'] as $detail) {
                DtJurnalKaryawan::create([
                    'ID_TR_JURNAL_KARYAWAN' => $jurnal->ID_TR_JURNAL_KARYAWAN,
                    'TGL_DT_KARYAWAN' => $detail['tgl_dt_karyawan'] ?? null,
                    'WAKTU_MULAI_KARYAWAN' => $detail['waktu_mulai_karyawan'] ?? null,
                    'WAKTU_SELESAI_KARYAWAN' => $detail['waktu_selesai_karyawan'] ?? null,
                    'KEGIATAN_KARYAWAN' => $detail['kegiatan_karyawan'] ?? null,
                    'INDIKATOR_KARYAWAN' => $detail['indikator_karyawan'] ?? null,
                    'STATUS_KEGIATAN_KARYAWAN' => $detail['status_kegiatan_karyawan'] ?? null,
                    'SARAN_KEGIATAN_KARYAWAN' => $detail['saran_kegiatan_karyawan'] ?? null,
                    'SOLUSI_KEGIATAN_KARYAWAN' => $detail['solusi_kegiatan_karyawan'] ?? null,
                    'KETERANGAN_KEGIATAN_KARYAWAN' => $detail['keterangan_kegiatan_karyawan'] ?? null,
                ]);
            }

            $jurnal->load(['karyawan', 'detailJurnal']);

            return ApiResponse::success(
                new JurnalKaryawanResource($jurnal),
                'Jurnal Karyawan berhasil disimpan',
                201
            );

        } catch (Exception $e) {
            return ApiResponse::error('Gagal menyimpan data: ' . $e->getMessage(), 500);
        }
    }

    public function show($id_tr_jurnal_karyawan): JsonResponse
    {
        try {
            $jurnal = JurnalKaryawan::where('STATUS_J_KARYAWAN', '!=', 'Dihapus')
                ->with(['karyawan', 'validator', 'detailJurnal'])
                ->find($id_tr_jurnal_karyawan);

            if (!$jurnal) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            $user = Auth::user();
            $isOwner = $jurnal->NIP_KARYAWAN === $user->NIP_KARYAWAN;

            // Get menus using the method directly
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
                    in_array($m->nama_menu, ['jurnal_karyawan_validate', 'jurnal_karyawan_reject']));
                $hasSign = collect($menus)->contains(fn($m) =>
                    $m->nama_menu === 'jurnal_karyawan_sign');

                if ($hasValidateReject) {
                    // Operator can see all
                } elseif ($hasSign && !$hasValidateReject) {
                    // Kepala Sekolah: only see validated/signed
                    if (!in_array($jurnal->STATUS_J_KARYAWAN, ['Sudah Divalidasi', 'Sudah Ditandatangani'])) {
                        return ApiResponse::error('Jurnal belum divalidasi', 403);
                    }
                } else {
                    return ApiResponse::error('Unauthorized', 403);
                }
            }

            return ApiResponse::success(
                new JurnalKaryawanResource($jurnal),
                'Data berhasil diambil'
            );

        } catch (Exception $e) {
            return ApiResponse::error('Gagal mengambil data: ' . $e->getMessage(), 500);
        }
    }

    public function update(UpdateJurnalKaryawanRequest $request, $id_tr_jurnal_karyawan): JsonResponse
    {
        try {
            $jurnal = JurnalKaryawan::where('STATUS_J_KARYAWAN', '!=', 'Dihapus')
                ->find($id_tr_jurnal_karyawan);

            if (!$jurnal) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            $user = Auth::user();

            // Check ownership
            if ($jurnal->NIP_KARYAWAN !== $user->NIP_KARYAWAN) {
                return ApiResponse::error('Unauthorized', 403);
            }

            // Only allow edit when status is Menunggu
            if ($jurnal->STATUS_J_KARYAWAN !== 'Menunggu') {
                return ApiResponse::error('Hanya dapat mengubah jurnal dengan status Menunggu', 403);
            }

            $validatedData = $request->validated();

            // Update header jurnal
            if (isset($validatedData['ketugasan_karyawan'])) {
                $jurnal->KETUGASAN_KARYAWAN = $validatedData['ketugasan_karyawan'];
            }
            if (isset($validatedData['minggu_karyawan'])) {
                $jurnal->MINGGU_KARYAWAN = $validatedData['minggu_karyawan'];
            }
            $jurnal->save();

            // Update/replace detail jurnal if provided
            if (isset($validatedData['detailJurnal'])) {
                DtJurnalKaryawan::where('ID_TR_JURNAL_KARYAWAN', $id_tr_jurnal_karyawan)->delete();

                foreach ($validatedData['detailJurnal'] as $detail) {
                    DtJurnalKaryawan::create([
                        'ID_TR_JURNAL_KARYAWAN' => $id_tr_jurnal_karyawan,
                        'TGL_DT_KARYAWAN' => $detail['tgl_dt_karyawan'] ?? null,
                        'WAKTU_MULAI_KARYAWAN' => $detail['waktu_mulai_karyawan'] ?? null,
                        'WAKTU_SELESAI_KARYAWAN' => $detail['waktu_selesai_karyawan'] ?? null,
                        'KEGIATAN_KARYAWAN' => $detail['kegiatan_karyawan'] ?? null,
                        'INDIKATOR_KARYAWAN' => $detail['indikator_karyawan'] ?? null,
                        'STATUS_KEGIATAN_KARYAWAN' => $detail['status_kegiatan_karyawan'] ?? null,
                        'SARAN_KEGIATAN_KARYAWAN' => $detail['saran_kegiatan_karyawan'] ?? null,
                        'SOLUSI_KEGIATAN_KARYAWAN' => $detail['solusi_kegiatan_karyawan'] ?? null,
                        'KETERANGAN_KEGIATAN_KARYAWAN' => $detail['keterangan_kegiatan_karyawan'] ?? null,
                    ]);
                }
            }

            $jurnal->load(['karyawan', 'detailJurnal']);

            return ApiResponse::success(
                new JurnalKaryawanResource($jurnal),
                'Jurnal Karyawan berhasil diperbarui'
            );

        } catch (Exception $e) {
            return ApiResponse::error('Gagal memperbarui data: ' . $e->getMessage(), 500);
        }
    }

    public function destroy($id_tr_jurnal_karyawan): JsonResponse
    {
        try {
            $jurnal = JurnalKaryawan::find($id_tr_jurnal_karyawan);

            if (!$jurnal) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            // Only allow delete when status is Menunggu
            if ($jurnal->STATUS_J_KARYAWAN !== 'Menunggu') {
                return ApiResponse::error('Jurnal hanya dapat dihapus jika statusnya masih Menunggu', 403);
            }

            $jurnal->update([
                'STATUS_J_KARYAWAN' => 'Dihapus',
            ]);

            return ApiResponse::success(null, 'Jurnal Karyawan berhasil dihapus');

        } catch (Exception $e) {
            return ApiResponse::error('Gagal menghapus data: ' . $e->getMessage(), 500);
        }
    }

    public function validateJurnal(ValidateJurnalKaryawanRequest $request, $id_tr_jurnal_karyawan): JsonResponse
    {
        try {
            $jurnal = JurnalKaryawan::find($id_tr_jurnal_karyawan);

            if (!$jurnal) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            if ($jurnal->STATUS_J_KARYAWAN !== 'Menunggu') {
                return ApiResponse::error('Jurnal dengan status ini tidak dapat divalidasi', 403);
            }

            $validatedData = $request->validated();
            $nip = Auth::user()->NIP_KARYAWAN;

            $status = 'Sudah Divalidasi';
            if (!empty($validatedData['catatan_validasi'])) {
                $status .= '#' . $validatedData['catatan_validasi'];
            }

            $jurnal->update([
                'STATUS_J_KARYAWAN' => $status,
                'NIP_VALIDATOR_KARYAWAN' => $nip,
            ]);

            $jurnal->load(['karyawan', 'validator', 'detailJurnal']);

            return ApiResponse::success(
                new JurnalKaryawanResource($jurnal),
                'Jurnal Karyawan berhasil divalidasi'
            );

        } catch (Exception $e) {
            return ApiResponse::error('Gagal memvalidasi data: ' . $e->getMessage(), 500);
        }
    }

    public function rejectJurnal(RejectJurnalKaryawanRequest $request, $id_tr_jurnal_karyawan): JsonResponse
    {
        try {
            $jurnal = JurnalKaryawan::find($id_tr_jurnal_karyawan);

            if (!$jurnal) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            if ($jurnal->STATUS_J_KARYAWAN !== 'Menunggu') {
                return ApiResponse::error('Jurnal dengan status ini tidak dapat ditolak', 403);
            }

            $validatedData = $request->validated();
            $nip = Auth::user()->NIP_KARYAWAN;

            $jurnal->update([
                'STATUS_J_KARYAWAN' => 'Ditolak#' . ($validatedData['catatan_validasi'] ?? ''),
                'NIP_VALIDATOR_KARYAWAN' => $nip,
            ]);

            $jurnal->load(['karyawan', 'validator', 'detailJurnal']);

            return ApiResponse::success(
                new JurnalKaryawanResource($jurnal),
                'Jurnal Karyawan berhasil ditolak'
            );

        } catch (Exception $e) {
            return ApiResponse::error('Gagal menolak data: ' . $e->getMessage(), 500);
        }
    }

    public function signJurnal(SignJurnalKaryawanRequest $request, $id_tr_jurnal_karyawan): JsonResponse
    {
        try {
            $jurnal = JurnalKaryawan::find($id_tr_jurnal_karyawan);

            if (!$jurnal) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            // Status check: must start with 'Sudah Divalidasi' (may have appended notes)
            $statusBase = explode('#', $jurnal->STATUS_J_KARYAWAN)[0];
            if ($statusBase !== 'Sudah Divalidasi') {
                return ApiResponse::error('Jurnal harus sudah divalidasi sebelum ditandatangani', 403);
            }

            $jurnal->update([
                'STATUS_J_KARYAWAN' => 'Sudah Ditandatangani',
            ]);

            $jurnal->load(['karyawan', 'validator', 'detailJurnal']);

            return ApiResponse::success(
                new JurnalKaryawanResource($jurnal),
                'Jurnal Karyawan berhasil ditandatangani'
            );

        } catch (Exception $e) {
            return ApiResponse::error('Gagal menandatangani data: ' . $e->getMessage(), 500);
        }
    }
}
