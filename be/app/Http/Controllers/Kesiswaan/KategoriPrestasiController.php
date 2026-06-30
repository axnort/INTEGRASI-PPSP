<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kesiswaan\StoreKategoriPrestasiRequest;
use App\Http\Requests\Kesiswaan\UpdateKategoriPrestasiRequest;
use App\Http\Resources\Kesiswaan\KategoriPrestasiResource;
use App\Models\KategoriPrestasi;
use App\Responses\ApiResponse;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

class KategoriPrestasiController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = $request->integer('per_page', 10);
        $filter = trim((string) $request->query('filter', $request->query('search', '')));

        $query = KategoriPrestasi::query()
            ->when($filter !== '', function ($query) use ($filter) {
                $query->where('NAMA_KAT_PRESTASI', 'like', '%' . $filter . '%');
            })
            ->orderByDesc('ID_REF_KAT_PRESTASI');

        if ($request->has('per_page') || $request->has('page')) {
            $data = $query->paginate($perPage);
            $list = KategoriPrestasiResource::collection($data->getCollection());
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
            $list = KategoriPrestasiResource::collection($data);
            $paginationData = null;
        }

        if ($data->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([$list, $paginationData], 'Data kategori prestasi berhasil diambil');
    }

    public function show($id): JsonResponse
    {
        $data = KategoriPrestasi::find($id);

        if (!$data) {
            return ApiResponse::error('Data kategori prestasi tidak ditemukan', 404);
        }

        return ApiResponse::success(new KategoriPrestasiResource($data), 'Data kategori prestasi berhasil diambil');
    }

    public function store(StoreKategoriPrestasiRequest $request): JsonResponse
    {
        try {
            $data = KategoriPrestasi::create($request->validated());
        } catch (QueryException) {
            return ApiResponse::error('Kategori prestasi gagal ditambahkan', 500);
        }

        return ApiResponse::success(new KategoriPrestasiResource($data), 'Kategori prestasi berhasil ditambahkan', 201);
    }

    public function update(UpdateKategoriPrestasiRequest $request, $id): JsonResponse
    {
        $data = KategoriPrestasi::find($id);

        if (!$data) {
            return ApiResponse::error('Data kategori prestasi tidak ditemukan', 404);
        }

        try {
            $data->update($request->validated());
        } catch (QueryException) {
            return ApiResponse::error('Kategori prestasi gagal diperbarui', 500);
        }

        return ApiResponse::success(new KategoriPrestasiResource($data), 'Kategori prestasi berhasil diperbarui');
    }

    public function destroy($id): JsonResponse
    {
        $data = KategoriPrestasi::find($id);

        if (!$data) {
            return ApiResponse::error('Data kategori prestasi tidak ditemukan', 404);
        }

        try {
            $data->delete();
        } catch (RuntimeException $exception) {
            return ApiResponse::error($exception->getMessage(), 409);
        } catch (QueryException $exception) {
            if ((int) $exception->getCode() === 23000) {
                return ApiResponse::error('Kategori prestasi tidak bisa dihapus karena masih digunakan', 409);
            }

            return ApiResponse::error('Kategori prestasi gagal dihapus', 500);
        }

        return ApiResponse::success(null, 'Kategori prestasi berhasil dihapus');
    }
}
