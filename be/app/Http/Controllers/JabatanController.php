<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreJabatanRequest;
use App\Http\Requests\UpdateJabatanRequest;
use App\Http\Resources\JabatanCollection;
use App\Http\Resources\JabatanResource;
use App\Http\Resources\KaryawanCollection;
use App\Models\JabatanStr;
use App\Models\Karyawan;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class JabatanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = $request->query('per_page');
        $filter = $request->query('filter', '');

        $query = JabatanStr::where('DESKRIPSI_JABATAN', 'like', "%$filter%")
            ->where('IS_VALID_JABATAN', 1)
            ->orderBy('ID_JABATAN', 'desc')
            ->with([
                'si_menu' => function ($query) {
                    $query->where('mst_si_menu.IS_DELETE', 0)->with('si');
                },
            ]);

        if ($request->has('per_page')) {
            $jabatan = $query->paginate($perPage);
            $list = new JabatanCollection($jabatan);
            $paginationData = [
                'current_page' => $jabatan->currentPage(),
                'last_page'    => $jabatan->lastPage(),
                'per_page'     => $jabatan->perPage(),
                'total'        => $jabatan->total(),
                'next_page_url'=> $jabatan->nextPageUrl(),
                'prev_page_url'=> $jabatan->previousPageUrl(),
            ];
        } else {
            $jabatan = $query->get();
            $list = new JabatanCollection($jabatan);
            $paginationData = null;
        }

        if ($jabatan->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([
            $list,
            $paginationData
        ], 'Data jabatan berhasil diambil');
    }

    public function show($id_jabatan): JsonResponse
    {
        $jabatan = JabatanStr::with([
            'si_menu' => function ($query) {
                $query->where('mst_si_menu.IS_DELETE', 0)->with('si');
            },
        ])->find($id_jabatan);

        if (!$jabatan || !$jabatan->IS_VALID_JABATAN) {
            return ApiResponse::error('Data jabatan tidak ditemukan', 404);
        }

        return ApiResponse::success(new JabatanResource($jabatan), 'Data jabatan berhasil diambil');
    }

    public function store(StoreJabatanRequest $request): JsonResponse
    {
        $data = $request->validated();

        $newJabatan = new JabatanStr();

        $newJabatan->fill([
            'DESKRIPSI_JABATAN' => $data['deskripsi_jabatan'] ?? null,
            'IS_VALID_JABATAN' => $data['is_valid_jabatan'] ?? null,
        ]);

        $newJabatan->save();

        return ApiResponse::success(new JabatanResource($newJabatan), 'Data jabatan berhasil disimpan', 201);
    }

    public function update(UpdateJabatanRequest $request, $id_jabatan): JsonResponse
    {
        $jabatan = JabatanStr::find($id_jabatan);

        if (!$jabatan || !$jabatan->IS_VALID_JABATAN) {
            return ApiResponse::error('Data jabatan tidak ditemukan', 404);
        }

        $data = $request->validated();

        $jabatan->fill([
            'DESKRIPSI_JABATAN' => $data['deskripsi_jabatan'] ?? $jabatan->DESKRIPSI_JABATAN,
            'IS_VALID_JABATAN' => $data['is_valid_jabatan'] ?? $jabatan->IS_VALID_JABATAN,
        ]);

        $jabatan->save();

        return ApiResponse::success(new JabatanResource($jabatan), 'Data jabatan berhasil diperbarui');
    }

    public function destroy($id_jabatan): JsonResponse
    {
        $jabatan = JabatanStr::find($id_jabatan);

        if (!$jabatan) {
            return ApiResponse::error('Data jabatan tidak ditemukan', 404);
        }

        $jabatan->IS_VALID_JABATAN = 0;
        $jabatan->save();

        return ApiResponse::success(null, 'Data jabatan berhasil dihapus');
    }
}
