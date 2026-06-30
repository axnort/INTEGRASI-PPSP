<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StoreRefKonsentrasiKeahlianRequest;
use App\Http\Requests\Kurikulum\UpdateRefKonsentrasiKeahlianRequest;
use App\Http\Resources\Kurikulum\RefKonsentrasiKeahlianResource;
use App\Models\Kurikulum\RefKonsentrasiKeahlian;
use App\Services\AutoIncrementManual;
use Illuminate\Http\Request;

class RefKonsentrasiKeahlianController extends Controller
{
    // Menampilkan Daftar Konsentrasi Keahlian
    public function index(Request $request)
    {
        $refKonsentrasiKeahlian = RefKonsentrasiKeahlian::with(
            'programKeahlian:ID_PROG_KEAHLIAN,NAMA_PROG_KEAHLIAN'
        )->withCount('mapel as jumlah_mapel')
        ->orderBy('ID_KONSENTRASI_KEAHLIAN', 'asc');

        if ($request->boolean('all')) {
            return response()->json([
                'message' => 'Daftar semua konsentrasi keahlian',
                'data' => RefKonsentrasiKeahlianResource::collection(
                    $refKonsentrasiKeahlian->get()
                ),
            ], 200);
        }

        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);
        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $refKonsentrasiKeahlian = $refKonsentrasiKeahlian->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Daftar semua konsentrasi keahlian',
            'data' => RefKonsentrasiKeahlianResource::collection($refKonsentrasiKeahlian->getCollection()),
            'meta' => [
                'page' => $refKonsentrasiKeahlian->currentPage(),
                'pages' => $refKonsentrasiKeahlian->lastPage(),
                'per_page' => $refKonsentrasiKeahlian->perPage(),
                'total' => $refKonsentrasiKeahlian->total(),
            ],
        ], 200);
    }

    // Menambah Konsentrasi Keahlian
    public function store(StoreRefKonsentrasiKeahlianRequest $request)
    {
        $validated = $request->validated();
        $validated['ID_KONSENTRASI_KEAHLIAN'] = AutoIncrementManual::generateId('ref_konsentrasi_keahlian', 'ID_KONSENTRASI_KEAHLIAN');

        $refKonsentrasiKeahlian = RefKonsentrasiKeahlian::create($validated)->refresh();
        $refKonsentrasiKeahlian->load(['programKeahlian'])->loadCount('mapel as jumlah_mapel');

        return response()->json([
            'message' => 'Konsentrasi keahlian berhasil ditambahkan',
            'data' => new RefKonsentrasiKeahlianResource($refKonsentrasiKeahlian)
        ], 201);
    }

    // Menampilkan Konsentrasi Keahlian Berdasarkan ID
    public function show(RefKonsentrasiKeahlian $refKonsentrasiKeahlian)
    {
        $refKonsentrasiKeahlian->load([
            'programKeahlian:ID_PROG_KEAHLIAN,NAMA_PROG_KEAHLIAN'
        ])->loadCount('mapel as jumlah_mapel');
        
        return response()->json([
            'message' => 'Detail konsentrasi keahlian ditemukan',
            'data' => new RefKonsentrasiKeahlianResource($refKonsentrasiKeahlian)
        ]);
    }

    // Mengubah Konsentrasi Keahlian
    public function update(UpdateRefKonsentrasiKeahlianRequest $request, RefKonsentrasiKeahlian $refKonsentrasiKeahlian)
    {
        $validated = $request->validated();

        $refKonsentrasiKeahlian->update($validated);
        $refKonsentrasiKeahlian->load(['programKeahlian'])->loadCount('mapel as jumlah_mapel');

        return response()->json([
            'message' => 'Konsentrasi keahlian berhasil diupdate',
            'data' => new RefKonsentrasiKeahlianResource($refKonsentrasiKeahlian)
        ]);
    }

    // Menghapus Konsentrasi Keahlian
    public function destroy(RefKonsentrasiKeahlian $refKonsentrasiKeahlian)
    {
        $refKonsentrasiKeahlian->delete();

        return response()->json([
            'message' => 'Konsentrasi keahlian berhasil dihapus'
        ]);
    }

    // Mencari Konsentrasi Keahlian
    public function search(Request $request)
    {
        $keyword = $request->keyword;

        $refKonsentrasiKeahlian = RefKonsentrasiKeahlian::with(
            'programKeahlian:ID_PROG_KEAHLIAN,NAMA_PROG_KEAHLIAN'
        )->withCount('mapel as jumlah_mapel')
        ->when($keyword, function ($refKonsentrasiKeahlian) use ($keyword) {
            $refKonsentrasiKeahlian->where('NAMA_KONSENTRASI_KEAHLIAN', 'like', "%$keyword%");
        })->orderBy("ID_KONSENTRASI_KEAHLIAN", "desc");

        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);
        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $refKonsentrasiKeahlian = $refKonsentrasiKeahlian->paginate($perPage)->appends($request->query());

        if ($refKonsentrasiKeahlian->isEmpty()) {
            return response()->json([
                'message' => 'Data Konsentrasi Keahlian tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'message' => 'Data Konsentrasi Keahlian ditemukan',
            'data' => RefKonsentrasiKeahlianResource::collection($refKonsentrasiKeahlian->getCollection()),
            'meta' => [
                'page' => $refKonsentrasiKeahlian->currentPage(),
                'pages' => $refKonsentrasiKeahlian->lastPage(),
                'per_page' => $refKonsentrasiKeahlian->perPage(),
                'total' => $refKonsentrasiKeahlian->total(),
            ],
        ], 200);
    }
}
