<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreSiMenuRequest;
use App\Http\Requests\UpdateSiMenuRequest;
use App\Http\Resources\SiMenuCollection;
use App\Http\Resources\SiMenuResource;
use App\Models\SiMenu;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SiMenuController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = $request->query('per_page');
        $filter = $request->query('filter', '');

        $query = SiMenu::where('NAMA_MENU', 'like', "%$filter%")
            ->with('si')
            ->where('IS_DELETE', 0)
            ->orderBy('ID_SI_ROLE_MENU', 'desc');

        if ($request->has('per_page')) {
            $data = $query->paginate($perPage);
            $list = new SiMenuCollection($data);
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
            $list = new SiMenuCollection($data);
            $paginationData = null;
        }

        if ($data->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([
            $list, 
            $paginationData
        ], 'Data menu berhasil diambil');
    }

    public function show($id_menu): JsonResponse
    {
        $data = SiMenu::find($id_menu);

        if (!$data || $data->IS_DELETE) {
            return ApiResponse::error('Data menu tidak ditemukan', 404);
        }

        return ApiResponse::success(new SiMenuResource($data), 'Data menu berhasil diambil');
    }

    public function store(StoreSiMenuRequest $request): JsonResponse
    {
        $data = $request->validated();

        $newData = new SiMenu();
        $newData->IS_DELETE = 0;

        $newData->fill([
            'ID_SI' => $data['id_si'] ?? null,
            'NAMA_MENU' => $data['nama_menu'] ?? null,
            'DESKRIPSI_MENU' => $data['deskripsi_menu'] ?? null,
        ]);

        $newData->save();

        return ApiResponse::success(new SiMenuResource($newData), 'Data menu berhasil disimpan', 201);
    }

    public function update(UpdateSiMenuRequest $request, $id_menu): JsonResponse
    {
        $data = SiMenu::find($id_menu);

        if (!$data || $data->IS_DELETE) {
            return ApiResponse::error('Data menu tidak ditemukan', 404);
        }

        $validatedData = $request->validated();

        $data->fill([
            'ID_SI' => $validatedData['id_si'] ?? $data->ID_SI,
            'DESKRIPSI_MENU' => $validatedData['deskripsi_menu'] ?? $data->DESKRIPSI_MENU,
        ]);
        $data->save();

        return ApiResponse::success(new SiMenuResource($data), 'Data menu berhasil diperbarui');
    }

    public function destroy($id_menu): JsonResponse
    {
        $data = SiMenu::find($id_menu);

        if (!$data || $data->IS_DELETE) {
            return ApiResponse::error('Data menu tidak ditemukan', 404);
        }

        $data->IS_DELETE = 1;
        $data->save();

        return ApiResponse::success(null, 'Data menu berhasil dihapus');
    }
}
