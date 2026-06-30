<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StoreMstTingkatRequest;
use App\Http\Requests\Kurikulum\UpdateMstTingkatRequest;
use App\Http\Resources\Kurikulum\MstTingkatResource;
use App\Models\Kurikulum\MstTingkat;
use Illuminate\Http\Request;

class MstTingkatController extends Controller
{
    // Menampilkan Daftar Tingkat
    public function index(Request $request)
    {
        $mstTingkat = MstTingkat::with([
            'kelas' => function ($query) {
                $query->where('IS_DELETE', 0);
            }
        ])->where('IS_DELETE', 0);

        // optional filter
        if ($request->NAMA_TINGKATAN) {
            $mstTingkat->where('NAMA_TINGKATAN', 'like', '%' . $request->NAMA_TINGKATAN . '%');
        }

        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);
        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $mstTingkat = $mstTingkat->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data Tingkat berhasil diambil',
            'data' => MstTingkatResource::collection($mstTingkat->getCollection()),
            'meta' => [
                'page' => $mstTingkat->currentPage(),
                'pages' => $mstTingkat->lastPage(),
                'per_page' => $mstTingkat->perPage(),
                'total' => $mstTingkat->total(),
            ],
        ], 200);
    }

    // Meenambah Tingkat Baru
    public function store(StoreMstTingkatRequest $request)
    {
        $validated = $request->validated();

        $validated['IS_DELETE'] = 0;

        $mstTingkat = MstTingkat::create($validated);
        $mstTingkat->load(['kelas' => fn($query) => $query->where('IS_DELETE', 0)]);

        return response()->json([
            'message' => 'Data Tingkat berhasil ditambahkan',
            'data' => new MstTingkatResource($mstTingkat),
        ], 201);
    }

    // Menampilkan Tingkat Berdasarkan ID
    public function show(MstTingkat $mstTingkat)
    {
        if ($mstTingkat->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data tidak ditemukan'
            ], 404);
        }

        $mstTingkat->load([
            'kelas' => fn($query) => $query->where('IS_DELETE', 0),
        ]);

        return response()->json([
            'message' => 'Data Tingkat berhasil diambil',
            'data' => new MstTingkatResource($mstTingkat),
        ], 200);
    }

    // Mengubah Data Tingkat
    public function update(UpdateMstTingkatRequest $request, MstTingkat $mstTingkat)
    {
        if ($mstTingkat->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data sudah dihapus'
            ], 400);
        }

        $validated = $request->validated();

        $mstTingkat->update($validated);
        $mstTingkat->load(['kelas' => fn($query) => $query->where('IS_DELETE', 0)]);

        return response()->json([
            'message' => 'Data Tingkat berhasil diupdate',
            'data' => new MstTingkatResource($mstTingkat),
        ], 200);
    }

    // Menghapus Data Tingkat
    public function destroy(MstTingkat $mstTingkat)
    {
        if ($mstTingkat->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data sudah dihapus'
            ], 200);
        }

        $mstTingkat->update([
            'IS_DELETE' => 1,
        ]);

        return response()->json([
            'message' => 'Data Tingkat berhasil dihapus'
        ], 200);
    }

    // Mencari Data Tingkat
    public function search(Request $request)
    {
        $keyword = $request->keyword;

        $mstTingkat = MstTingkat::with([
            'kelas' => fn($query) => $query->where('IS_DELETE', 0),
        ])
            ->where('IS_DELETE', 0)
            ->where(function ($mstTingkat) use ($keyword) {
                $mstTingkat->where('NAMA_TINGKATAN', 'like', '%' . $keyword . '%');
            });

        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);
        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $mstTingkat = $mstTingkat->paginate($perPage)->appends($request->query());

        if ($mstTingkat->isEmpty()) {
            return response()->json([
                'message' => 'Data tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'message' => 'Data ditemukan',
            'data' => MstTingkatResource::collection($mstTingkat->getCollection()),
            'meta' => [
                'page' => $mstTingkat->currentPage(),
                'pages' => $mstTingkat->lastPage(),
                'per_page' => $mstTingkat->perPage(),
                'total' => $mstTingkat->total(),
            ],
        ], 200);
    }

}
