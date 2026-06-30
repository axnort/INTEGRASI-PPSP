<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kesiswaan\StoreReferensiPrestasiRequest;
use App\Http\Requests\Kesiswaan\UpdateReferensiPrestasiRequest;
use App\Http\Resources\Kesiswaan\ReferensiPrestasiResource;
use App\Models\ReferensiPrestasi;
use App\Responses\ApiResponse;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

class ReferensiPrestasiController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = $request->integer('per_page', 10);
        $filter = trim((string) $request->query('filter', $request->query('search', '')));

        $query = ReferensiPrestasi::with('kategoriPrestasi')
            ->when($filter !== '', function ($query) use ($filter) {
                $query->where(function ($subQuery) use ($filter) {
                    $subQuery->where('NAMA_PRESTASI', 'like', '%' . $filter . '%')
                        ->orWhere('JENIS_PRESTASI', 'like', '%' . $filter . '%');
                });
            })
            ->orderByDesc('ID_REF_PRESTASI');

        if ($request->has('per_page') || $request->has('page')) {
            $data = $query->paginate($perPage);
            $list = ReferensiPrestasiResource::collection($data->getCollection());
            $paginationData = [
                'current_page' => $data->currentPage(),
                'last_page' => $data->lastPage(),
                'per_page' => $data->perPage(),
                'total' => $data->total(),
                'next_page_url' => $data->nextPageUrl(),
                'prev_page_url' => $data->previousPageUrl(),
            ];
        } else {
            $data = $query->get();
            $list = ReferensiPrestasiResource::collection($data);
            $paginationData = null;
        }

        if ($data->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([$list, $paginationData], 'Data poin prestasi berhasil diambil');
    }

    public function show($id): JsonResponse
    {
        $data = ReferensiPrestasi::with('kategoriPrestasi')->find($id);

        if (!$data) {
            return ApiResponse::error('Data poin prestasi tidak ditemukan', 404);
        }

        return ApiResponse::success(new ReferensiPrestasiResource($data), 'Data poin prestasi berhasil diambil');
    }

    public function store(StoreReferensiPrestasiRequest $request): JsonResponse
    {
        try {
            $data = ReferensiPrestasi::create($request->validated())->load('kategoriPrestasi');
        } catch (QueryException) {
            return ApiResponse::error('Data poin prestasi gagal ditambahkan', 500);
        }

        return ApiResponse::success(new ReferensiPrestasiResource($data), 'Data poin prestasi berhasil ditambahkan', 201);
    }

    public function update(UpdateReferensiPrestasiRequest $request, $id): JsonResponse
    {
        $data = ReferensiPrestasi::find($id);

        if (!$data) {
            return ApiResponse::error('Data poin prestasi tidak ditemukan', 404);
        }

        try {
            $data->update($request->validated());
            $data->load('kategoriPrestasi');
        } catch (QueryException) {
            return ApiResponse::error('Data poin prestasi gagal diperbarui', 500);
        }

        return ApiResponse::success(new ReferensiPrestasiResource($data), 'Data poin prestasi berhasil diperbarui');
    }

    public function destroy($id): JsonResponse
    {
        $data = ReferensiPrestasi::find($id);

        if (!$data) {
            return ApiResponse::error('Data poin prestasi tidak ditemukan', 404);
        }

        try {
            $data->delete();
        } catch (RuntimeException $exception) {
            return ApiResponse::error($exception->getMessage(), 409);
        } catch (QueryException $exception) {
            if ((int) $exception->getCode() === 23000) {
                return ApiResponse::error('Data poin prestasi tidak bisa dihapus karena masih digunakan pada data lain', 409);
            }

            return ApiResponse::error('Data poin prestasi gagal dihapus', 500);
        }

        return ApiResponse::success(null, 'Data poin prestasi berhasil dihapus');
    }
}
