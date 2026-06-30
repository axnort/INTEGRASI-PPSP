<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePresensiKaryawanRequest;
use App\Http\Resources\PresensiKaryawanCollection;
use App\Http\Resources\PresensiKaryawanResource;
use App\Models\PresensiKaryawan;
use App\Models\Karyawan;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class PresensiController extends Controller
{
    /**
     * Karyawan melakukan presensi (masukkan NIP/NIY atau nama)
     */
    public function presensiKaryawan(StorePresensiKaryawanRequest $request): JsonResponse
    {
        $data = $request->validated();

        $nip = $data['nip_karyawan'] ?? null;
        $nama = $data['nama_karyawan'] ?? null;

        if (!$nip && !$nama) {
            return ApiResponse::error('NIP atau nama wajib diisi', 422);
        }

        if ($nama && !$nip) {
            $user = Karyawan::where('NAMA_KARYAWAN', $nama)->where('IS_DELETE', 0)->first();
            if (!$user) {
                return ApiResponse::notFound('Karyawan tidak ditemukan dengan nama tersebut');
            }
            $nip = $user->NIP_KARYAWAN;
        } else {
            $user = Karyawan::where('NIP_KARYAWAN', $nip)->where('IS_DELETE', 0)->first();
            if (!$user) {
                return ApiResponse::notFound('Karyawan tidak ditemukan');
            }
        }

        $presensi = PresensiKaryawan::create([
            'NIP_KARYAWAN' => $nip,
            'STATUS_PRESENSI_KARYAWAN' => 'present',
            'WAKTU_MASUK' => now(),
        ]);

        return ApiResponse::success(new PresensiKaryawanResource($presensi), 'Presensi karyawan berhasil dicatat', 201);
    }

    /**
     * List presensi karyawan
     */
    public function index(Request $request): JsonResponse
    {
        $perPage = $request->query('per_page');
        $filter = $request->query('filter', '');
        $query = PresensiKaryawan::query()->orderBy('ID_PRESENSI_KARYAWAN', 'desc');

        if ($filter !== '') {
            $query->where('NIP_KARYAWAN', 'like', "%$filter%")
                  ->orWhere('STATUS_PRESENSI_KARYAWAN', 'like', "%$filter%");
        }

        if ($request->has('per_page')) {
            $items = $query->paginate($perPage);
            $list = new PresensiKaryawanCollection($items);
            $paginationData = [
                'current_page' => $items->currentPage(),
                'last_page' => $items->lastPage(),
                'per_page' => $items->perPage(),
                'total' => $items->total(),
            ];
        } else {
            $items = $query->get();
            $list = new PresensiKaryawanCollection($items);
            $paginationData = null;
        }

        if ($items->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([$list, $paginationData], 'Data presensi karyawan berhasil diambil');
    }

    /**
     * Ambil presensi guru (diambil dari jurnal mengajar)
     */
    public function presensiGuru(Request $request): JsonResponse
    {
        // Presensi guru tercatat di tr_jurnal_mengajar; reuse existing model
        $perPage = $request->query('per_page');
        $filter = $request->query('filter', '');

        $query = \App\Models\JurnalMengajar::query()->orderBy('ID_JURNAL_MENGAJAR', 'desc');

        if ($filter !== '') {
            $query->where('NIP_KARYAWAN', 'like', "%$filter%")
                  ->orWhere('KETUGASAN_GURU', 'like', "%$filter%");
        }

        if ($request->has('per_page')) {
            $items = $query->paginate($perPage);
            $paginationData = [
                'current_page' => $items->currentPage(),
                'last_page' => $items->lastPage(),
                'per_page' => $items->perPage(),
                'total' => $items->total(),
            ];
        } else {
            $items = $query->get();
            $paginationData = null;
        }

        if ($items->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([$items, $paginationData], 'Data presensi guru (jurnal mengajar) berhasil diambil');
    }
}
