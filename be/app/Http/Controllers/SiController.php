<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreSiRequest;
use App\Http\Requests\UpdateSiRequest;
use App\Http\Resources\SiCollection;
use App\Http\Resources\SiResource;
use App\Models\SI;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SiController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = $request->query('perPage'); 
        $filter = $request->query('filter', '');

        $query = SI::where('IS_DELETE', 0)
            ->where(function ($query) use ($filter) {
                $query->where('NAMA_SI', 'like', "%$filter%")
                    ->orWhere('DESKRIPSI_SI', 'like', "%$filter%");
            })
            ->orderBy('ID_SI', 'desc');

        if ($request->has('perPage')) {
            $data = $query->paginate($perPage);
            $list = new SiCollection($data);
            $paginationData = [
                'current_page' => $data->currentPage(),
                'last_page'    => $data->lastPage(),
                'per_page'     => $data->perPage(),
                'total'        => $data->total(),
                'next_page_url'=> $data->nextPageUrl(),
                'prev_page_url'=> $data->previousPageUrl(),
            ];
        } else {
            $data = $query->get();
            $list = new SiCollection($data);
            $paginationData = null;
        }

        if ($data->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([$list, $paginationData], 'Data berhasil diambil');
    }

    public function show($id_si): JsonResponse
    {
        $data = SI::with(['si_menu' => function ($query) {
            $query->where('IS_DELETE', 0);
        }])->find($id_si);

        if (!$data || $data->IS_DELETE) {
            return ApiResponse::error('Data tidak ditemukan', 404);
        }

        return ApiResponse::success(new SiResource($data), 'Data berhasil diambil');
    }

    public function store(StoreSiRequest $request): JsonResponse
    {
        $data = $request->validated();

        $newData = new SI();
        $newData->IS_DELETE = 0;

        $newData->fill([
            'NAMA_SI' => $data['nama_si'] ?? null,
            'DESKRIPSI_SI' => $data['deskripsi_si'] ?? null,
        ]);

        $newData->save();

        return ApiResponse::success(new SiResource($newData), 'Data berhasil disimpan', 201);
    }

    public function update(UpdateSiRequest $request, $id_si): JsonResponse
    {
        $data = SI::find($id_si);

        if (!$data || $data->IS_DELETE) {
            return ApiResponse::error('Data tidak ditemukan', 404);
        }

        $validatedData = $request->validated();

        $data->fill([
            'NAMA_SI' => $validatedData['nama_si'] ?? $data->NAMA_SI,
            'DESKRIPSI_SI' => $validatedData['deskripsi_si'] ?? $data->DESKRIPSI_SI,
        ]);

        $data->save();

        return ApiResponse::success(new SiResource($data), 'Data berhasil diperbarui');
    }

    public function destroy($id_si): JsonResponse
    {
        $data = SI::find($id_si);

        if (!$data || $data->IS_DELETE) {
            return ApiResponse::error('Data tidak ditemukan', 404);
        }

        // update IS_DELETE
        $data->IS_DELETE = 1;
        $data->save();

        // Cascade soft-delete: tandai semua menu turunan SI ini sebagai terhapus
        $data->si_menu()->update(['IS_DELETE' => 1]);

        return ApiResponse::success(null, 'Data berhasil dihapus');
    }
}