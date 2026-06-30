<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePresensiKaryawanRequest;
use App\Http\Resources\PresensiKaryawanResource;
use App\Models\PresensiKaryawan;
use App\Models\Karyawan;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;

class PresensiGuruController extends Controller
{
    /**
     * Display a listing of presensi guru (all records).
     */
    public function index(Request $request): JsonResponse
    {
        $user = Auth::user();
        $menus = $user->getAccessibleMenus();
        
        $hasReadAll = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'presensi_guru_read');
        
        if (!$hasReadAll) {
            return ApiResponse::error('Anda tidak memiliki izin untuk melihat data presensi guru', 403);
        }

        $perPage = $request->query('per_page', 10);
        $filterNip = $request->query('nip_karyawan', '');
        $filterDate = $request->query('tgl_masuk', '');

        // Get only karyawan with guru jabatan
        $guruNips = Karyawan::whereHas('jabatanStr', function($q) {
            $q->where('ref_jabatan_str.DESKRIPSI_JABATAN', 'like', '%Guru%');
        })->pluck('NIP_KARYAWAN')->toArray();

        $query = PresensiKaryawan::with('karyawan')
            ->whereIn('NIP_KARYAWAN', $guruNips)
            ->where('STATUS_PRESENSI_KARYAWAN', '!=', 'Dihapus')
            ->orderBy('ID_PRESENSI_KARYAWAN', 'desc');

        if ($filterNip !== '') {
            $query->where(function($q) use ($filterNip) {
                $q->where('NIP_KARYAWAN', 'like', "%$filterNip%")
                  ->orWhereHas('karyawan', function($kq) use ($filterNip) {
                      $kq->where('NAMA_KARYAWAN', 'like', "%$filterNip%");
                  });
            });
        }

        if ($filterDate !== '') {
            $query->whereDate('WAKTU_MASUK', $filterDate);
        }

        $presensi = $query->paginate($perPage);
        $data = PresensiKaryawanResource::collection($presensi);

        return ApiResponse::success([
            'items' => $data,
            'pagination' => [
                'currentPage' => $presensi->currentPage(),
                'lastPage' => $presensi->lastPage(),
                'perPage' => $presensi->perPage(),
                'total' => $presensi->total(),
                'nextPageUrl' => $presensi->nextPageUrl(),
                'prevPageUrl' => $presensi->previousPageUrl(),
            ]
        ], 'Data presensi guru berhasil diambil');
    }

    /**
     * Display a listing of presensi guru (own records only).
     */
    public function indexSaya(Request $request): JsonResponse
    {
        $user = Auth::user();
        $menus = $user->getAccessibleMenus();
        
        $hasReadOwnOnly = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'presensi_guru_saya');
        
        if (!$hasReadOwnOnly) {
            return ApiResponse::error('Anda tidak memiliki izin untuk melihat data presensi Anda', 403);
        }

        $nip = $user->NIP_KARYAWAN;
        $perPage = $request->query('per_page', 10);
        $filterDate = $request->query('tgl_masuk', '');

        $query = PresensiKaryawan::where('NIP_KARYAWAN', $nip)
            ->where('STATUS_PRESENSI_KARYAWAN', '!=', 'Dihapus')
            ->with('karyawan')
            ->orderBy('ID_PRESENSI_KARYAWAN', 'desc');

        if ($filterDate !== '') {
            $query->whereDate('WAKTU_MASUK', $filterDate);
        }

        $presensi = $query->paginate($perPage);
        $data = PresensiKaryawanResource::collection($presensi);

        return ApiResponse::success([
            'items' => $data,
            'pagination' => [
                'currentPage' => $presensi->currentPage(),
                'lastPage' => $presensi->lastPage(),
                'perPage' => $presensi->perPage(),
                'total' => $presensi->total(),
                'nextPageUrl' => $presensi->nextPageUrl(),
                'prevPageUrl' => $presensi->previousPageUrl(),
            ]
        ], 'Data presensi guru Anda berhasil diambil');
    }

    /**
     * Store a newly created presensi guru (manual, when no lesson plan).
     */
    public function store(StorePresensiKaryawanRequest $request): JsonResponse
    {
        $user = Auth::user();
        $menus = $user->getAccessibleMenus();
        
        $hasCreatePermission = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'presensi_guru_create');
        
        if (!$hasCreatePermission) {
            return ApiResponse::error('Anda tidak memiliki izin untuk membuat presensi', 403);
        }

        try {
            $data = $request->validated();
            \Log::info('Validated presensi guru data:', $data);
            
            // Use provided nip_karyawan if exists, otherwise use current user's NIP
            $nipKaryawan = $data['nip_karyawan'] ?? $user->NIP_KARYAWAN;
            
            // Keep only the fields that belong in the database
            $createData = [
                'NIP_KARYAWAN' => $nipKaryawan,
                'WAKTU_MASUK' => $data['waktu_masuk'],
                'WAKTU_KELUAR' => $data['waktu_keluar'],
                'STATUS_PRESENSI_KARYAWAN' => 'Menunggu',
            ];
            
            \Log::info('Creating presensi guru with data:', $createData);
            $presensi = PresensiKaryawan::create($createData);
            $presensi->load('karyawan');

            return ApiResponse::success(
                new PresensiKaryawanResource($presensi),
                'Presensi guru berhasil dicatat',
                201
            );
        } catch (\Exception $e) {
            \Log::error('Presensi guru create error:', [
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString()
            ]);
            return ApiResponse::error('Terjadi kesalahan: ' . $e->getMessage(), 422);
        }
    }

    /**
     * Display the specified presensi guru.
     */
    public function show($id): JsonResponse
    {
        $presensi = PresensiKaryawan::with('karyawan')->findOrFail($id);
        
        $user = Auth::user();
        
        // Check if user can view this record
        if ($presensi->NIP_KARYAWAN !== $user->NIP_KARYAWAN) {
            $menus = $user->getAccessibleMenus();
            $hasReadAll = collect($menus)->contains(fn($m) => 
                $m->nama_menu === 'presensi_guru_read');
            
            if (!$hasReadAll) {
                return ApiResponse::error('Anda tidak memiliki izin untuk melihat data presensi ini', 403);
            }
        }

        return ApiResponse::success(new PresensiKaryawanResource($presensi), 'Data presensi berhasil diambil');
    }

    /**
     * Update the specified presensi guru.
     */
    public function update(Request $request, $id): JsonResponse
    {
        $presensi = PresensiKaryawan::findOrFail($id);
        $user = Auth::user();
        
        // Check authorization
        if ($presensi->NIP_KARYAWAN !== $user->NIP_KARYAWAN) {
            $menus = $user->getAccessibleMenus();
            $hasUpdatePermission = collect($menus)->contains(fn($m) => 
                $m->nama_menu === 'presensi_guru_update');
            
            if (!$hasUpdatePermission) {
                return ApiResponse::error('Anda tidak memiliki izin untuk mengubah presensi ini', 403);
            }
        } else {
            $menus = $user->getAccessibleMenus();
            $hasUpdatePermission = collect($menus)->contains(fn($m) => 
                $m->nama_menu === 'presensi_guru_update');
            
            if (!$hasUpdatePermission) {
                return ApiResponse::error('Anda tidak memiliki izin untuk mengubah presensi', 403);
            }
        }

        if ($presensi->STATUS_PRESENSI_KARYAWAN != "Menunggu") {
            return ApiResponse::error("Data tidak dapat diubah", Response::HTTP_UNAUTHORIZED);
        }

        $data = $request->validate([
            'tgl_masuk' => ['sometimes', 'date_format:Y-m-d'],
            'jam_masuk' => ['sometimes', 'date_format:H:i'],
            'jam_keluar' => ['sometimes', 'date_format:H:i'],
        ]);

        $updateData = [];

        // Gabung dengan tanggal dari waktu_masuk yang existing jika hanya jam yang diupdate
        if ($request->has('tgl_masuk')) {
            $tanggal = $data['tgl_masuk'] ?? $presensi->WAKTU_MASUK->toDateString();
            if (isset($data['jam_masuk'])) {
                $updateData['WAKTU_MASUK'] = $tanggal . ' ' . $data['jam_masuk'] . ':00';
            }
            if (isset($data['jam_keluar'])) {
                $updateData['WAKTU_KELUAR'] = $tanggal . ' ' . $data['jam_keluar'] . ':00';
            }
        } elseif (isset($data['jam_masuk']) || isset($data['jam_keluar'])) {
            $tanggal = $presensi->WAKTU_MASUK->toDateString();
            if (isset($data['jam_masuk'])) {
                $updateData['WAKTU_MASUK'] = $tanggal . ' ' . $data['jam_masuk'] . ':00';
            }
            if (isset($data['jam_keluar'])) {
                $updateData['WAKTU_KELUAR'] = $tanggal . ' ' . $data['jam_keluar'] . ':00';
            }
        }
        
        $presensi->update($updateData);
        $presensi->load('karyawan');

        return ApiResponse::success(
            new PresensiKaryawanResource($presensi),
            'Presensi berhasil diubah'
        );
    }

    /**
     * Delete the specified presensi guru (soft delete - set status to Dihapus).
     */
    public function destroy($id): JsonResponse
    {
        $presensi = PresensiKaryawan::findOrFail($id);
        $user = Auth::user();
        
        $menus = $user->getAccessibleMenus();
        $hasDeletePermission = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'presensi_guru_delete');
        
        if (!$hasDeletePermission) {
            return ApiResponse::error('Anda tidak memiliki izin untuk menghapus presensi', 403);
        }

        if ($presensi->STATUS_PRESENSI_KARYAWAN != "Menunggu") {
            return ApiResponse::error("Data tidak dapat dihapus", Response::HTTP_UNAUTHORIZED);
        }

        $presensi->update(['STATUS_PRESENSI_KARYAWAN' => 'Dihapus']);

        return ApiResponse::success(null, 'Presensi guru berhasil dihapus', 200);
    }

    /**
     * Get unique list of teachers for filtering.
     */
    public function getGuruList(Request $request): JsonResponse
    {
        $user = Auth::user();
        $menus = $user->getAccessibleMenus();
        
        $hasAccess = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'presensi_guru_read' || $m->nama_menu === 'presensi_guru_create');
        
        if (!$hasAccess) {
            return ApiResponse::error('Anda tidak memiliki izin untuk melihat data guru', 403);
        }

        // Get ALL karyawan with guru jabatan
        $gurus = Karyawan::whereHas('jabatanStr', function($q) {
            $q->where('ref_jabatan_str.DESKRIPSI_JABATAN', 'like', '%Guru%');
        })
        ->select('NIP_KARYAWAN as nip_karyawan', 'NAMA_KARYAWAN as nama_karyawan', 'NAMA_LENGKAP_GELAR as nama_lengkap_gelar')
        ->orderBy('NAMA_KARYAWAN', 'asc')
        ->get();

        return ApiResponse::success($gurus, 'Daftar guru berhasil diambil');
    }

    /**
     * Get grouped list of gurus with presensi.
     */
    public function getGroupedList(Request $request): JsonResponse
    {
        $user = Auth::user();
        $menus = $user->getAccessibleMenus();
        
        $hasReadAll = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'presensi_guru_read');
        
        if (!$hasReadAll) {
            return ApiResponse::error('Anda tidak memiliki izin untuk melihat data presensi guru', 403);
        }

        // Get all karyawan that have guru jabatan
        $guruNips = Karyawan::whereHas('jabatanStr', function($q) {
            $q->where('ref_jabatan_str.DESKRIPSI_JABATAN', 'like', '%Guru%');
        })->pluck('NIP_KARYAWAN')->toArray();

        $perPage = $request->query('per_page', 10);

        // Get unique gurus with presensi (grouped)
        $gurus = Karyawan::whereIn('NIP_KARYAWAN', $guruNips)
            ->whereIn('NIP_KARYAWAN', 
                PresensiKaryawan::where('STATUS_PRESENSI_KARYAWAN', '!=', 'Dihapus')
                    ->distinct()
                    ->pluck('NIP_KARYAWAN')
            )
            ->select('NIP_KARYAWAN', 'NAMA_KARYAWAN', 'NAMA_LENGKAP_GELAR')
            ->orderBy('NAMA_KARYAWAN', 'asc')
            ->paginate($perPage);

        // Add presensi count for each guru
        $data = $gurus->map(function ($g) {
            return [
                'nip_karyawan' => $g->NIP_KARYAWAN,
                'nama_lengkap_gelar' => $g->NAMA_LENGKAP_GELAR,
                'presensi_count' => PresensiKaryawan::where('NIP_KARYAWAN', $g->NIP_KARYAWAN)
                    ->where('STATUS_PRESENSI_KARYAWAN', '!=', 'Dihapus')
                    ->count(),
            ];
        });

        return ApiResponse::success([
            'items' => $data,
            'pagination' => [
                'currentPage' => $gurus->currentPage(),
                'lastPage' => $gurus->lastPage(),
                'perPage' => $gurus->perPage(),
                'total' => $gurus->total(),
                'nextPageUrl' => $gurus->nextPageUrl(),
                'prevPageUrl' => $gurus->previousPageUrl(),
            ]
        ], 'Data guru berhasil diambil');
    }

    /**
     * Get presensi details for a specific guru.
     */
    public function getByNip($nip_karyawan, Request $request): JsonResponse
    {
        $user = Auth::user();
        $menus = $user->getAccessibleMenus();
        
        $hasReadAll = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'presensi_guru_read');
        
        if (!$hasReadAll) {
            return ApiResponse::error('Anda tidak memiliki izin untuk melihat data presensi', 403);
        }

        $presensi = PresensiKaryawan::where('NIP_KARYAWAN', $nip_karyawan)
            ->where('STATUS_PRESENSI_KARYAWAN', '!=', 'Dihapus')
            ->with('karyawan')
            ->orderBy('WAKTU_MASUK', 'desc')
            ->get();

        $data = PresensiKaryawanResource::collection($presensi);

        return ApiResponse::success($data, 'Data presensi guru berhasil diambil');
    }

    /**
     * Validate presensi guru (by Waka Kurikulum).
     */
    public function validatePresensi($id): JsonResponse
    {
        $presensi = PresensiKaryawan::findOrFail($id);
        $user = Auth::user();
        
        $menus = $user->getAccessibleMenus();
        $hasValidatePermission = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'presensi_guru_validasi');
        
        if (!$hasValidatePermission) {
            return ApiResponse::error('Anda tidak memiliki izin untuk memvalidasi presensi', 403);
        }

        if ($presensi->STATUS_PRESENSI_KARYAWAN != "Menunggu") {
            return ApiResponse::error("Data tidak dapat divalidasi", Response::HTTP_UNAUTHORIZED);
        }

        $presensi->update(['STATUS_PRESENSI_KARYAWAN' => 'Divalidasi']);
        $presensi->load('karyawan');

        return ApiResponse::success(
            new PresensiKaryawanResource($presensi),
            'Presensi guru berhasil divalidasi'
        );
    }

    /**
     * Reject presensi guru (by Waka Kurikulum).
     */
    public function rejectPresensi($id): JsonResponse
    {
        $presensi = PresensiKaryawan::findOrFail($id);
        $user = Auth::user();
        
        $menus = $user->getAccessibleMenus();
        $hasRejectPermission = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'presensi_guru_reject');
        
        if (!$hasRejectPermission) {
            return ApiResponse::error('Anda tidak memiliki izin untuk menolak presensi', 403);
        }

        if ($presensi->STATUS_PRESENSI_KARYAWAN != "Menunggu") {
            return ApiResponse::error("Data tidak dapat ditolak", Response::HTTP_UNAUTHORIZED);
        }

        $presensi->update(['STATUS_PRESENSI_KARYAWAN' => 'Ditolak']);
        $presensi->load('karyawan');

        return ApiResponse::success(
            new PresensiKaryawanResource($presensi),
            'Presensi guru berhasil ditolak'
        );
    }
}
