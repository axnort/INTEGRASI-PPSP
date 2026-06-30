<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreUnitRequest;
use App\Http\Requests\UpdateUnitRequest;
use App\Http\Resources\UnitCollection;
use App\Http\Resources\UnitResource;
use App\Models\Unit;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UnitController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = $request->query('per_page');
        $filter = $request->query('filter', '');

        $query = Unit::where('IS_DELETE', 0)
            ->where(function ($q) use ($filter) {
                $q->where('NAMA_UNIT', 'like', "%$filter%")
                    ->orWhere('KODE_UNIT', 'like', "%$filter%");
            })
            ->orderBy('ID_UNIT', 'desc');

        if ($request->has('per_page')) {
            $units = $query->paginate($perPage);
            $list = new UnitCollection($units);
            $paginationData = [
                'current_page'  => $units->currentPage(),
                'last_page'     => $units->lastPage(),
                'per_page'      => $units->perPage(),
                'total'         => $units->total(),
                'next_page_url' => $units->nextPageUrl(),
                'prev_page_url' => $units->previousPageUrl(),
            ];
        } else {
            $units = $query->get();
            $list = new UnitCollection($units);
            $paginationData = null;
        }

        if ($units->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([
            $list,
            $paginationData
        ], 'Data unit berhasil diambil');
    }

    public function show($id_unit): JsonResponse
    {
        $unit = Unit::where('ID_UNIT', $id_unit)->where('IS_DELETE', 0)->first();

        if (!$unit) {
            return ApiResponse::error('Data unit tidak ditemukan', 404);
        }

        return ApiResponse::success(new UnitResource($unit), 'Data unit berhasil diambil');
    }

    public function store(StoreUnitRequest $request): JsonResponse
    {
        $data = $request->validated();

        $newUnit = new Unit();
        $newUnit->fill([
            'KODE_UNIT' => $data['kode_unit'] ?? null,
            'NAMA_UNIT' => $data['nama_unit'] ?? null,
            'NIP_KARYAWAN' => $data['nip_karyawan'] ?? null,
        ]);
        $newUnit->save();

        return ApiResponse::success(new UnitResource($newUnit), 'Data unit berhasil disimpan', 201);
    }

    public function update(UpdateUnitRequest $request, $id_unit): JsonResponse
    {
        $unit = Unit::where('ID_UNIT', $id_unit)->where('IS_DELETE', 0)->first();

        if (!$unit) {
            return ApiResponse::error('Data unit tidak ditemukan', 404);
        }

        $data = $request->validated();

        $unit->fill([
            'KODE_UNIT' => $data['kode_unit'] ?? $unit->KODE_UNIT,
            'NAMA_UNIT' => $data['nama_unit'] ?? $unit->NAMA_UNIT,
            'NIP_KARYAWAN' => $data['nip_karyawan'] ?? $unit->NIP_KARYAWAN,
        ]);
        $unit->save();

        return ApiResponse::success(new UnitResource($unit), 'Data unit berhasil diperbarui');
    }

    public function destroy($id_unit): JsonResponse
    {
        $unit = Unit::where('ID_UNIT', $id_unit)->where('IS_DELETE', 0)->first();

        if (!$unit) {
            return ApiResponse::error('Data unit tidak ditemukan', 404);
        }

        $unit->IS_DELETE = 1;
        $unit->save();

        return ApiResponse::success(null, 'Data unit berhasil dihapus');
    }
}
