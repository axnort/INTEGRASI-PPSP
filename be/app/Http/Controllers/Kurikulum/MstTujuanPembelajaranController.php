<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Exports\TujuanPembelajaranExport;
use App\Http\Requests\Kurikulum\StoreMstTujuanPembelajaranRequest;
use App\Http\Requests\Kurikulum\UpdateMstTujuanPembelajaranRequest;
use App\Http\Resources\Kurikulum\MstTujuanPembelajaranResource;
use App\Models\Kurikulum\MstTujuanPembelajaran;
use App\Services\AutoIncrementManual;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;

class MstTujuanPembelajaranController extends Controller
{

    public function index(Request $request)
    {
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);

        $mstTujuanPembelajaran = MstTujuanPembelajaran::with('capaianPembelajaran')
            ->where('IS_DELETE', 0)
            ->orderBy('ID_TUJUAN_PEMB', 'desc');

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $mstTujuanPembelajaran = $mstTujuanPembelajaran->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data Tujuan Pembelajaran berhasil diambil',
            'data' => MstTujuanPembelajaranResource::collection($mstTujuanPembelajaran->getCollection()),
            'meta' => [
                'page' => $mstTujuanPembelajaran->currentPage(),
                'pages' => $mstTujuanPembelajaran->lastPage(),
                'per_page' => $mstTujuanPembelajaran->perPage(),
                'total' => $mstTujuanPembelajaran->total(),
            ],
        ], 200);
    }

    public function store(StoreMstTujuanPembelajaranRequest $request)
    {
        $validated = $request->validated();

        $validated['ID_TUJUAN_PEMB'] = AutoIncrementManual::generateId('mst_tujuan_pembelajaran', 'ID_TUJUAN_PEMB');
        $validated['IS_DELETE'] = 0;

        $mstTujuanPembelajaran = MstTujuanPembelajaran::create($validated);
        $mstTujuanPembelajaran->load('capaianPembelajaran');

        return response()->json([
            'message' => 'Tujuan Pembelajaran berhasil ditambahkan',
            'data' => new MstTujuanPembelajaranResource($mstTujuanPembelajaran),
        ], 201);
    }

    public function show(MstTujuanPembelajaran $mstTujuanPembelajaran)
    {
        if ($mstTujuanPembelajaran->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data tidak ditemukan',
            ], 404);
        }

        $mstTujuanPembelajaran->load('capaianPembelajaran');

        return response()->json([
            'message' => 'Data Tujuan Pembelajaran berhasil diambil',
            'data' => new MstTujuanPembelajaranResource($mstTujuanPembelajaran),
        ], 200);
    }

    public function update(UpdateMstTujuanPembelajaranRequest $request, MstTujuanPembelajaran $mstTujuanPembelajaran)
    {
        if ($mstTujuanPembelajaran->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data sudah dihapus',
            ], 400);
        }

        $validated = $request->validated();

        $mstTujuanPembelajaran->update($validated);
        $mstTujuanPembelajaran->load('capaianPembelajaran');

        return response()->json([
            'message' => 'Tujuan Pembelajaran berhasil diupdate',
            'data' => new MstTujuanPembelajaranResource($mstTujuanPembelajaran),
        ], 200);
    }

    public function destroy(MstTujuanPembelajaran $mstTujuanPembelajaran)
    {
        if ($mstTujuanPembelajaran->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data sudah dihapus',
            ], 200);
        }

        $mstTujuanPembelajaran->update([
            'IS_DELETE' => 1,
        ]);

        return response()->json([
            'message' => 'Tujuan Pembelajaran berhasil dihapus',
        ], 200);
    }

    public function search(Request $request)
    {
        $keyword = $request->keyword;
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);

        $mstTujuanPembelajaran = MstTujuanPembelajaran::with('capaianPembelajaran')
            ->where('IS_DELETE', 0)
            ->when($keyword !== '', function ($query) use ($keyword) {
                $query->where(function ($query) use ($keyword) {
                    $query->where('DESKRIPSI_TUJUAN_PEMB', 'like', '%' . $keyword . '%');
                });
            })
            ->orderBy('ID_TUJUAN_PEMB', 'desc');

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $mstTujuanPembelajaran = $mstTujuanPembelajaran->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data Tujuan Pembelajaran ditemukan',
            'data' => MstTujuanPembelajaranResource::collection($mstTujuanPembelajaran->getCollection()),
            'meta' => [
                'page' => $mstTujuanPembelajaran->currentPage(),
                'pages' => $mstTujuanPembelajaran->lastPage(),
                'per_page' => $mstTujuanPembelajaran->perPage(),
                'total' => $mstTujuanPembelajaran->total(),
            ],
        ], 200);
    }

    public function export(Request $request)
    {
        $validated = $request->validate([
            'keyword' => 'nullable|string|max:254',
        ]);

        $keyword = $validated['keyword'] ?? null;
        $timestamp = now()->format('Ymd_His');

        return Excel::download(
            new TujuanPembelajaranExport($keyword),
            "Tujuan_Pembelajaran_{$timestamp}.xlsx"
        );
    }

}
