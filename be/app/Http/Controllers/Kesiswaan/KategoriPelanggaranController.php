<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kesiswaan\StoreKategoriPelanggaranRequest;
use App\Http\Requests\Kesiswaan\UpdateKategoriPelanggaranRequest;
use App\Http\Resources\Kesiswaan\KategoriPelanggaranResource;
use App\Models\KategoriPelanggaran;
use App\Responses\ApiResponse;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

class KategoriPelanggaranController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = $request->integer('per_page', 10);
        $filter = trim((string) $request->query('filter', $request->query('search', '')));

        $query = KategoriPelanggaran::query()
            ->when($filter !== '', function ($query) use ($filter) {
                $query->where('NAMA_KAT_PELANGGARAN', 'like', '%' . $filter . '%');
            })
            ->orderByDesc('ID_REF_KAT_PELANGGARAN');

        if ($request->has('per_page') || $request->has('page')) {
            $data = $query->paginate($perPage);
            $list = KategoriPelanggaranResource::collection($data->getCollection());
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
            $list = KategoriPelanggaranResource::collection($data);
            $paginationData = null;
        }

        if ($data->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([$list, $paginationData], 'Data kategori pelanggaran berhasil diambil');
    }

    public function show($id): JsonResponse
    {
        $data = KategoriPelanggaran::find($id);

        if (!$data) {
            return ApiResponse::error('Data kategori pelanggaran tidak ditemukan', 404);
        }

        return ApiResponse::success(new KategoriPelanggaranResource($data), 'Data kategori pelanggaran berhasil diambil');
    }

    public function store(StoreKategoriPelanggaranRequest $request): JsonResponse
    {
        try {
            $data = KategoriPelanggaran::create($request->validated());
        } catch (QueryException) {
            return ApiResponse::error('Kategori pelanggaran gagal ditambahkan', 500);
        }

        return ApiResponse::success(new KategoriPelanggaranResource($data), 'Kategori pelanggaran berhasil ditambahkan', 201);
    }

    public function update(UpdateKategoriPelanggaranRequest $request, $id): JsonResponse
    {
        $data = KategoriPelanggaran::find($id);

        if (!$data) {
            return ApiResponse::error('Data kategori pelanggaran tidak ditemukan', 404);
        }

        try {
            $data->update($request->validated());
        } catch (QueryException) {
            return ApiResponse::error('Kategori pelanggaran gagal diperbarui', 500);
        }

        return ApiResponse::success(new KategoriPelanggaranResource($data), 'Kategori pelanggaran berhasil diperbarui');
    }

    public function destroy($id): JsonResponse
    {
        $data = KategoriPelanggaran::find($id);

        if (!$data) {
            return ApiResponse::error('Data kategori pelanggaran tidak ditemukan', 404);
        }

        try {
            $data->delete();
        } catch (RuntimeException $exception) {
            return ApiResponse::error($exception->getMessage(), 409);
        } catch (QueryException $exception) {
            if ((int) $exception->getCode() === 23000) {
                return ApiResponse::error('Kategori pelanggaran tidak bisa dihapus karena masih digunakan', 409);
            }

            return ApiResponse::error('Kategori pelanggaran gagal dihapus', 500);
        }

        return ApiResponse::success(null, 'Kategori pelanggaran berhasil dihapus');
    }
}
