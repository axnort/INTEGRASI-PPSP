<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePresensiKaryawanRequest;
use App\Http\Requests\UpdatePresensiKaryawanRequest;
use App\Http\Resources\PresensiKaryawanResource;
use App\Models\PresensiKaryawan;
use App\Models\Karyawan;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;

class PresensiKaryawanController extends Controller
{
    /**
     * Display a listing of presensi karyawan (all records).
     */
    public function index(Request $request): JsonResponse
    {
        $user = Auth::user();
        $menus = $user->getAccessibleMenus();
        
        $hasReadAll = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'presensi_karyawan_read');
        
        if (!$hasReadAll) {
            return ApiResponse::error('Anda tidak memiliki izin untuk melihat data presensi karyawan', 403);
        }

        $perPage = $request->query('per_page', 10);
        $filter = $request->query('filter', '');
        $filterDate = $request->query('tgl_masuk', '');

    
        // Get all karyawan that have guru jabatan (exclude guru from karyawan presensi list)
        $guruNips = Karyawan::whereHas('jabatanStr', function($q) {
            $q->where('ref_jabatan_str.DESKRIPSI_JABATAN', 'like', '%Guru%');
        })->pluck('NIP_KARYAWAN')->toArray();

        $query = PresensiKaryawan::with('karyawan')
            ->whereNotIn('NIP_KARYAWAN', $guruNips)
            ->where('STATUS_PRESENSI_KARYAWAN', '!=', 'Dihapus')
            ->orderBy('ID_PRESENSI_KARYAWAN', 'desc');

        if ($filter !== '') {
            $query->where(function ($q) use ($filter) {
                $q->where('NIP_KARYAWAN', 'like', "%{$filter}%")
                ->orWhereHas('karyawan', function ($karyawan) use ($filter) {
                    $karyawan->where('NAMA_KARYAWAN', 'like', "%{$filter}%");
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
        ], 'Data presensi karyawan berhasil diambil');
    }

    /**
     * Display a listing of presensi karyawan (own records only).
     */
    public function indexSaya(Request $request): JsonResponse
    {
        $user = Auth::user();
        $menus = $user->getAccessibleMenus();
        
        $hasReadOwnOnly = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'presensi_karyawan_saya');
        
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
        ], 'Data presensi karyawan Anda berhasil diambil');
    }

    /**
     * Display the specified presensi karyawan.
     */
    public function show($id): JsonResponse
    {
        $presensi = PresensiKaryawan::with('karyawan')->findOrFail($id);
        
        $user = Auth::user();
        
        // Check if user can view this record
        if ($presensi->NIP_KARYAWAN !== $user->NIP_KARYAWAN) {
            $menus = $user->getAccessibleMenus();
            $hasReadAll = collect($menus)->contains(fn($m) => 
                $m->nama_menu === 'presensi_karyawan_read');
            
            if (!$hasReadAll) {
                return ApiResponse::error('Anda tidak memiliki izin untuk melihat data presensi ini', 403);
            }
        }

        return ApiResponse::success(new PresensiKaryawanResource($presensi), 'Data presensi karyawan berhasil diambil');
    }

    /**
     * Store a newly created presensi karyawan.
     */
    public function store(StorePresensiKaryawanRequest $request): JsonResponse
    {
        $user = Auth::user();
        $menus = $user->getAccessibleMenus();
        
        $hasCreatePermission = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'presensi_karyawan_create');
        
        if (!$hasCreatePermission) {
            return ApiResponse::error('Anda tidak memiliki izin untuk membuat presensi', 403);
        }

        try {
            $data = $request->validated();
            \Log::info('Validated presensi karyawan data:', $data);
            
            // Use provided nip_karyawan if exists, otherwise use current user's NIP
            $nipKaryawan = $data['nip_karyawan'] ?? $user->NIP_KARYAWAN;
            
            // Keep only the fields that belong in the database
            $createData = [
                'NIP_KARYAWAN' => $nipKaryawan,
                'WAKTU_MASUK' => $data['waktu_masuk'],
                'WAKTU_KELUAR' => $data['waktu_keluar'],
                'STATUS_PRESENSI_KARYAWAN' => 'Menunggu',
            ];
            
            \Log::info('Creating presensi karyawan with data:', $createData);
            $presensi = PresensiKaryawan::create($createData);
            $presensi->load('karyawan');

            return ApiResponse::success(
                new PresensiKaryawanResource($presensi),
                'Presensi karyawan berhasil dicatat',
                201
            );
        } catch (\Exception $e) {
            \Log::error('Presensi karyawan create error:', [
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString()
            ]);
            return ApiResponse::error('Terjadi kesalahan: ' . $e->getMessage(), 422);
        }
    }

    /**
     * Update the specified presensi karyawan.
     */
    public function update(UpdatePresensiKaryawanRequest $request, $id): JsonResponse
    {
        $presensi = PresensiKaryawan::findOrFail($id);
        $user = Auth::user();
        
        // Check authorization
        if ($presensi->NIP_KARYAWAN !== $user->NIP_KARYAWAN) {
            $menus = $user->getAccessibleMenus();
            $hasUpdatePermission = collect($menus)->contains(fn($m) => 
                $m->nama_menu === 'presensi_karyawan_update');
            
            if (!$hasUpdatePermission) {
                return ApiResponse::error('Anda tidak memiliki izin untuk mengubah presensi ini', 403);
            }
        } else {
            $menus = $user->getAccessibleMenus();
            $hasUpdatePermission = collect($menus)->contains(fn($m) => 
                $m->nama_menu === 'presensi_karyawan_update');
            
            if (!$hasUpdatePermission) {
                return ApiResponse::error('Anda tidak memiliki izin untuk mengubah presensi', 403);
            }
        }

        if ($presensi->STATUS_PRESENSI_KARYAWAN != "Menunggu") {
            return ApiResponse::error("Data tidak bisa diubah", Response::HTTP_UNAUTHORIZED);
        }

        $data = $request->validated();
        $updateData = [];
        if (isset($data['waktu_masuk'])) {
            $updateData['WAKTU_MASUK'] = $data['waktu_masuk'];
        }
        if (isset($data['waktu_keluar'])) {
            $updateData['WAKTU_KELUAR'] = $data['waktu_keluar'];
        }
        $presensi->update($updateData);
        $presensi->load('karyawan');

        return ApiResponse::success(
            new PresensiKaryawanResource($presensi),
            'Presensi karyawan berhasil diubah'
        );
    }

    /**
     * Delete the specified presensi karyawan (soft delete - set status to Dihapus).
     */
    public function destroy($id): JsonResponse
    {
        $presensi = PresensiKaryawan::findOrFail($id);
        $user = Auth::user();
        
        $menus = $user->getAccessibleMenus();
        $hasDeletePermission = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'presensi_karyawan_delete');
        
        if (!$hasDeletePermission) {
            return ApiResponse::error('Anda tidak memiliki izin untuk menghapus presensi', 403);
        }

        if ($presensi->STATUS_PRESENSI_KARYAWAN != "Menunggu") {
            return ApiResponse::error("Data tidak bisa dihapus", Response::HTTP_UNAUTHORIZED);
        }

        $presensi->update(['STATUS_PRESENSI_KARYAWAN' => 'Dihapus']);

        return ApiResponse::success(null, 'Presensi karyawan berhasil dihapus', 200);
    }

    /**
     * Get unique list of employees for filtering.
     */
    public function getKaryawanList(Request $request): JsonResponse
    {
        $user = Auth::user();
        $menus = $user->getAccessibleMenus();
        
        $hasAccess = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'presensi_karyawan_read' || $m->nama_menu === 'presensi_karyawan_create');
        
        if (!$hasAccess) {
            return ApiResponse::error('Anda tidak memiliki izin untuk melihat data karyawan', 403);
        }

        // Get all karyawan that do NOT have guru jabatan (exclude guru from karyawan presensi list)
        $guruNips = Karyawan::whereHas('jabatanStr', function($q) {
            $q->where('ref_jabatan_str.DESKRIPSI_JABATAN', 'like', '%Guru%');
        })->pluck('NIP_KARYAWAN')->toArray();

        $karyawans = Karyawan::whereNotIn('NIP_KARYAWAN', $guruNips)
            ->select('NIP_KARYAWAN as nip_karyawan', 'NAMA_KARYAWAN as nama_karyawan', 'NAMA_LENGKAP_GELAR as nama_lengkap_gelar')
            ->orderBy('NAMA_KARYAWAN', 'asc')
            ->get();

        return ApiResponse::success($karyawans, 'Daftar karyawan berhasil diambil');
    }

    /**
     * Get presensi list grouped by employee (for show all mode).
     */
    public function getGroupedList(Request $request): JsonResponse
    {
        $user = Auth::user();
        $menus = $user->getAccessibleMenus();
        
        $hasReadAll = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'presensi_karyawan_read');
        
        if (!$hasReadAll) {
            return ApiResponse::error('Anda tidak memiliki izin untuk melihat data presensi karyawan', 403);
        }

        // Get all karyawan that have guru jabatan (exclude guru from karyawan presensi list)
        $guruNips = Karyawan::whereHas('jabatanStr', function($q) {
            $q->where('ref_jabatan_str.DESKRIPSI_JABATAN', 'like', '%Guru%');
        })->pluck('NIP_KARYAWAN')->toArray();

        $perPage = $request->query('per_page', 10);

        // Get unique karyawans with presensi (grouped)
        $karyawans = Karyawan::whereNotIn('NIP_KARYAWAN', $guruNips)
            ->whereIn('NIP_KARYAWAN', 
                PresensiKaryawan::where('STATUS_PRESENSI_KARYAWAN', '!=', 'Dihapus')
                    ->distinct()
                    ->pluck('NIP_KARYAWAN')
            )
            ->select('NIP_KARYAWAN', 'NAMA_KARYAWAN', 'NAMA_LENGKAP_GELAR')
            ->orderBy('NAMA_KARYAWAN', 'asc')
            ->paginate($perPage);

        // Add presensi count for each karyawan
        $data = $karyawans->map(function ($k) {
            return [
                'nip_karyawan' => $k->NIP_KARYAWAN,
                'nama_lengkap_gelar' => $k->NAMA_LENGKAP_GELAR,
                'presensi_count' => PresensiKaryawan::where('NIP_KARYAWAN', $k->NIP_KARYAWAN)
                    ->where('STATUS_PRESENSI_KARYAWAN', '!=', 'Dihapus')
                    ->count(),
            ];
        });

        return ApiResponse::success([
            'items' => $data,
            'pagination' => [
                'currentPage' => $karyawans->currentPage(),
                'lastPage' => $karyawans->lastPage(),
                'perPage' => $karyawans->perPage(),
                'total' => $karyawans->total(),
                'nextPageUrl' => $karyawans->nextPageUrl(),
                'prevPageUrl' => $karyawans->previousPageUrl(),
            ]
        ], 'Data karyawan berhasil diambil');
    }

    /**
     * Get presensi details for a specific employee.
     */
    public function getByNip($nip_karyawan, Request $request): JsonResponse
    {
        $user = Auth::user();
        $menus = $user->getAccessibleMenus();
        
        $hasReadAll = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'presensi_karyawan_read');
        
        if (!$hasReadAll) {
            return ApiResponse::error('Anda tidak memiliki izin untuk melihat data presensi', 403);
        }

        $presensi = PresensiKaryawan::where('NIP_KARYAWAN', $nip_karyawan)
            ->where('STATUS_PRESENSI_KARYAWAN', '!=', 'Dihapus')
            ->with('karyawan')
            ->orderBy('WAKTU_MASUK', 'desc')
            ->get();

        $data = PresensiKaryawanResource::collection($presensi);

        return ApiResponse::success($data, 'Data presensi karyawan berhasil diambil');
    }

    /**
     * Validate presensi karyawan (by Waka Kurikulum).
     */
    public function validatePresensi($id): JsonResponse
    {
        $presensi = PresensiKaryawan::findOrFail($id);
        $user = Auth::user();
        
        $menus = $user->getAccessibleMenus();
        $hasValidatePermission = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'presensi_karyawan_validasi');
        
        if (!$hasValidatePermission) {
            return ApiResponse::error('Anda tidak memiliki izin untuk memvalidasi presensi', 403);
        }

        if ($presensi->STATUS_PRESENSI_KARYAWAN != "Menunggu") {
            return ApiResponse::error("Data tidak bisa divalidasi", Response::HTTP_UNAUTHORIZED);
        }

        $presensi->update(['STATUS_PRESENSI_KARYAWAN' => 'Divalidasi']);
        $presensi->load('karyawan');

        return ApiResponse::success(
            new PresensiKaryawanResource($presensi),
            'Presensi karyawan berhasil divalidasi'
        );
    }

    /**
     * Reject presensi karyawan (by Waka Kurikulum).
     */
    public function rejectPresensi($id): JsonResponse
    {
        $presensi = PresensiKaryawan::findOrFail($id);
        $user = Auth::user();
        
        $menus = $user->getAccessibleMenus();
        $hasRejectPermission = collect($menus)->contains(fn($m) => 
            $m->nama_menu === 'presensi_karyawan_reject');
        
        if (!$hasRejectPermission) {
            return ApiResponse::error('Anda tidak memiliki izin untuk menolak presensi', 403);
        }

        if ($presensi->STATUS_PRESENSI_KARYAWAN != "Menunggu") {
            return ApiResponse::error("Data tidak bisa ditolak", Response::HTTP_UNAUTHORIZED);
        }

        $presensi->update(['STATUS_PRESENSI_KARYAWAN' => 'Ditolak']);
        $presensi->load('karyawan');

        return ApiResponse::success(
            new PresensiKaryawanResource($presensi),
            'Presensi karyawan berhasil ditolak'
        );
    }
}
