<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMstEvaluasiMandiriRequest;
use App\Http\Requests\UpdateMstEvaluasiMandiriRequest;
use App\Http\Resources\MstEvaluasiMandiriCollection;
use App\Http\Resources\MstEvaluasiMandiriResource;
use App\Models\MstEvaluasiMandiri;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MstEvaluasiMandiriController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = $request->query('per_page');
        $filter = $request->query('filter', '');

        $query = MstEvaluasiMandiri::where('IS_DELETE', 0)->orderBy('ID_MST_EVALUASI_MANDIRI', 'desc');
        if ($filter !== '') {
            $query->where('NAMA_KOMPETENSI_EVALUASI', 'like', "%$filter%");
        }

        if ($request->has('per_page')) {
            $items = $query->paginate($perPage);
            $list = new MstEvaluasiMandiriCollection($items);
            $paginationData = [
                'current_page' => $items->currentPage(),
                'last_page' => $items->lastPage(),
                'per_page' => $items->perPage(),
                'total' => $items->total(),
            ];
        } else {
            $items = $query->get();
            $list = new MstEvaluasiMandiriCollection($items);
            $paginationData = null;
        }

        if ($items->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([$list, $paginationData], 'Data master evaluasi mandiri berhasil diambil');
    }

    public function show($id): JsonResponse
    {
        $m = MstEvaluasiMandiri::find($id);
        if (!$m || $m->IS_DELETE) {
            return ApiResponse::notFound('Data master evaluasi mandiri tidak ditemukan');
        }
        return ApiResponse::success(new MstEvaluasiMandiriResource($m), 'Data master evaluasi mandiri berhasil diambil');
    }

    public function store(StoreMstEvaluasiMandiriRequest $request): JsonResponse
    {
        $m = MstEvaluasiMandiri::create([
            'NAMA_KOMPETENSI_EVALUASI' => $request->nama_kompetensi_evaluasi,
            'IS_VALID_EVAL'            => $request->input('is_valid_eval', true),
            'IS_DELETE'                => false,
        ]);

        return ApiResponse::success(new MstEvaluasiMandiriResource($m), 'Data master evaluasi mandiri berhasil disimpan', 201);
    }

    public function update(UpdateMstEvaluasiMandiriRequest $request, $id): JsonResponse
    {
        $m = MstEvaluasiMandiri::find($id);
        if (!$m || $m->IS_DELETE) {
            return ApiResponse::notFound('Data master evaluasi mandiri tidak ditemukan');
        }

        $updateData = [];
        if ($request->has('nama_kompetensi_evaluasi')) {
            $updateData['NAMA_KOMPETENSI_EVALUASI'] = $request->nama_kompetensi_evaluasi;
        }
        if ($request->has('is_valid_eval')) {
            $updateData['IS_VALID_EVAL'] = $request->is_valid_eval;
        }
        if ($request->has('is_delete')) {
            $updateData['IS_DELETE'] = $request->is_delete;
        }

        $m->update($updateData);

        return ApiResponse::success(new MstEvaluasiMandiriResource($m), 'Data master evaluasi mandiri berhasil diperbarui');
    }

    public function destroy($id): JsonResponse
    {
        $m = MstEvaluasiMandiri::find($id);
        if (!$m) {
            return ApiResponse::notFound('Data master evaluasi mandiri tidak ditemukan');
        }

        $m->update(['IS_DELETE' => 1]);

        return ApiResponse::success(null, 'Data master evaluasi mandiri berhasil dihapus');
    }
}
