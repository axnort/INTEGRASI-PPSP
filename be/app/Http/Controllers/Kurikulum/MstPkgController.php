<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StoreMstPkgRequest;
use App\Http\Requests\Kurikulum\UpdateMstPkgRequest;
use App\Http\Resources\MstPkgCollection;
use App\Http\Resources\MstPkgResource;
use App\Models\MstPkg;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MstPkgController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = $request->query('per_page');
        $filter = $request->query('filter', '');

        $query = MstPkg::where('IS_DELETE', 0)->orderBy('ID_MST_PKG', 'desc');
        if ($filter !== '') {
            $query->where('NAMA_KOMPETENSI_PKG', 'like', "%$filter%");
        }

        if ($request->has('per_page')) {
            $items = $query->paginate($perPage);
            $list = new MstPkgCollection($items);
            $paginationData = [
                'current_page' => $items->currentPage(),
                'last_page' => $items->lastPage(),
                'per_page' => $items->perPage(),
                'total' => $items->total(),
            ];
        } else {
            $items = $query->get();
            $list = new MstPkgCollection($items);
            $paginationData = null;
        }

        if ($items->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([$list, $paginationData], 'Data master PKG berhasil diambil');
    }

    public function show($id): JsonResponse
    {
        $m = MstPkg::find($id);
        if (!$m || $m->IS_DELETE) {
            return ApiResponse::notFound('Data master PKG tidak ditemukan');
        }
        return ApiResponse::success(new MstPkgResource($m), 'Data master PKG berhasil diambil');
    }

    public function store(StoreMstPkgRequest $request): JsonResponse
    {
        $m = MstPkg::create([
            'NAMA_KOMPETENSI_PKG'  => $request->nama_kompetensi_pkg,
            'JENIS_KOMPETENSI_PKG' => $request->jenis_kompetensi_pkg,
            'BOBOT_KOMPETENSI_PKG' => $request->bobot_kompetensi_pkg,
            'IS_DELETE'            => false,
        ]);

        return ApiResponse::success(new MstPkgResource($m), 'Data master PKG berhasil disimpan', 201);
    }

    public function update(UpdateMstPkgRequest $request, $id): JsonResponse
    {
        $m = MstPkg::find($id);
        if (!$m || $m->IS_DELETE) {
            return ApiResponse::notFound('Data master PKG tidak ditemukan');
        }

        $updateData = [];
        if ($request->has('nama_kompetensi_pkg')) {
            $updateData['NAMA_KOMPETENSI_PKG'] = $request->nama_kompetensi_pkg;
        }
        if ($request->has('jenis_kompetensi_pkg')) {
            $updateData['JENIS_KOMPETENSI_PKG'] = $request->jenis_kompetensi_pkg;
        }
        if ($request->has('bobot_kompetensi_pkg')) {
            $updateData['BOBOT_KOMPETENSI_PKG'] = $request->bobot_kompetensi_pkg;
        }
        if ($request->has('is_delete')) {
            $updateData['IS_DELETE'] = $request->is_delete;
        }

        $m->update($updateData);

        return ApiResponse::success(new MstPkgResource($m), 'Data master PKG berhasil diperbarui');
    }

    public function destroy($id): JsonResponse
    {
        $m = MstPkg::find($id);
        if (!$m) {
            return ApiResponse::notFound('Data master PKG tidak ditemukan');
        }

        $m->update(['IS_DELETE' => 1]);

        return ApiResponse::success(null, 'Data master PKG berhasil dihapus');
    }
}
