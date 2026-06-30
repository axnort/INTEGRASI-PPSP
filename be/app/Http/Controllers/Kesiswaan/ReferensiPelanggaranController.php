<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kesiswaan\StoreReferensiPelanggaranRequest;
use App\Http\Requests\Kesiswaan\UpdateReferensiPelanggaranRequest;
use App\Http\Resources\Kesiswaan\ReferensiPelanggaranResource;
use App\Models\ReferensiPelanggaran;
use App\Responses\ApiResponse;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

class ReferensiPelanggaranController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = $request->integer('per_page', 10);
        $filter = trim((string) $request->query('filter', $request->query('search', '')));

        $query = ReferensiPelanggaran::with('kategoriPelanggaran')
            ->when($filter !== '', function ($query) use ($filter) {
                $query->where(function ($subQuery) use ($filter) {
                    $subQuery->where('NAMA_PELANGGARAN', 'like', '%' . $filter . '%')
                        ->orWhere('JENIS_PELANGGARAN', 'like', '%' . $filter . '%');
                });
            })
            ->orderByDesc('ID_REF_PELANGGARAN');

        if ($request->has('per_page') || $request->has('page')) {
            $data = $query->paginate($perPage);
            $list = ReferensiPelanggaranResource::collection($data->getCollection());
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
            $list = ReferensiPelanggaranResource::collection($data);
            $paginationData = null;
        }

        if ($data->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([$list, $paginationData], 'Data poin pelanggaran berhasil diambil');
    }

    public function show($id): JsonResponse
    {
        $data = ReferensiPelanggaran::with('kategoriPelanggaran')->find($id);

        if (!$data) {
            return ApiResponse::error('Data poin pelanggaran tidak ditemukan', 404);
        }

        return ApiResponse::success(new ReferensiPelanggaranResource($data), 'Data poin pelanggaran berhasil diambil');
    }

    public function store(StoreReferensiPelanggaranRequest $request): JsonResponse
    {
        try {
            $data = ReferensiPelanggaran::create($request->validated())->load('kategoriPelanggaran');
        } catch (QueryException) {
            return ApiResponse::error('Data poin pelanggaran gagal ditambahkan', 500);
        }

        return ApiResponse::success(new ReferensiPelanggaranResource($data), 'Data poin pelanggaran berhasil ditambahkan', 201);
    }

    public function update(UpdateReferensiPelanggaranRequest $request, $id): JsonResponse
    {
        $data = ReferensiPelanggaran::find($id);

        if (!$data) {
            return ApiResponse::error('Data poin pelanggaran tidak ditemukan', 404);
        }

        try {
            $data->update($request->validated());
            $data->load('kategoriPelanggaran');
        } catch (QueryException) {
            return ApiResponse::error('Data poin pelanggaran gagal diperbarui', 500);
        }

        return ApiResponse::success(new ReferensiPelanggaranResource($data), 'Data poin pelanggaran berhasil diperbarui');
    }

    public function destroy($id): JsonResponse
    {
        $data = ReferensiPelanggaran::find($id);

        if (!$data) {
            return ApiResponse::error('Data poin pelanggaran tidak ditemukan', 404);
        }

        try {
            $data->delete();
        } catch (RuntimeException $exception) {
            return ApiResponse::error($exception->getMessage(), 409);
        } catch (QueryException $exception) {
            if ((int) $exception->getCode() === 23000) {
                return ApiResponse::error('Data poin pelanggaran tidak bisa dihapus karena masih digunakan pada data lain', 409);
            }

            return ApiResponse::error('Data poin pelanggaran gagal dihapus', 500);
        }

        return ApiResponse::success(null, 'Data poin pelanggaran berhasil dihapus');
    }
}
