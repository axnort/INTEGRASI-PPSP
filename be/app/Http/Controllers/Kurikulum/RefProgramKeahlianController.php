<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StoreRefProgramKeahlianRequest;
use App\Http\Requests\Kurikulum\UpdateRefProgramKeahlianRequest;
use App\Http\Resources\Kurikulum\RefProgramKeahlianResource;
use App\Models\Kurikulum\MstKurikulum;
use App\Models\Kurikulum\RefProgramKeahlian;
use App\Services\AutoIncrementManual;
use Illuminate\Http\Request;

class RefProgramKeahlianController extends Controller
{

    // Menampilkan Daftar Program Keahlian
    public function index(Request $request)
    {
        $refProgramKeahlian = RefProgramKeahlian::with([
            'kurikulum:ID_KURIKULUM,NAMA_KURIKULUM',
        ])->withCount([
            'konsentrasiKeahlian as jumlah_konsentrasi',
            'mapel as jumlah_mapel'
        ])->orderBy('ID_PROG_KEAHLIAN', 'asc');

        if ($request->boolean('all')) {
            return response()->json([
                'message' => 'Data Program Keahlian berhasil diambil',
                'data' => RefProgramKeahlianResource::collection($refProgramKeahlian->get()),
            ], 200);
        }

        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);
        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $refProgramKeahlian = $refProgramKeahlian->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data Program Keahlian berhasil diambil',
            'data' => RefProgramKeahlianResource::collection($refProgramKeahlian->getCollection()),
            'meta' => [
                'page' => $refProgramKeahlian->currentPage(),
                'pages' => $refProgramKeahlian->lastPage(),
                'per_page' => $refProgramKeahlian->perPage(),
                'total' => $refProgramKeahlian->total(),
            ],
        ], 200);
    }

    // Menambah Program Keahlian
    public function store(StoreRefProgramKeahlianRequest $request)
    {
        $validated = $request->validated();
        
        $kurikulum = MstKurikulum::find($validated['ID_KURIKULUM']);

        if($kurikulum->STATUS_KURIKULUM !== 'Aktif') {
            return response()->json([
                'message' => 'Data Program Keahlian tidak bisa ditambahkan karena Kurikulum tidak aktif',
            ], 400);
        }

        if(RefProgramKeahlian::where('NAMA_PROG_KEAHLIAN', $request->NAMA_PROG_KEAHLIAN)->exists()) {
            return response()->json([
                'message' => 'Data Program Keahlian sudah ada',
            ], 400);
        }

        $validated['ID_PROG_KEAHLIAN'] = AutoIncrementManual::generateId('ref_program_keahlian', 'ID_PROG_KEAHLIAN');
        $refProgramKeahlian = RefProgramKeahlian::create($validated)->refresh();
        $refProgramKeahlian->load('kurikulum:ID_KURIKULUM,NAMA_KURIKULUM')
            ->loadCount([
                'konsentrasiKeahlian',
                'mapel',
            ]);

        return response()->json([
            'message' => 'Data Program Keahlian berhasil ditambahkan',
            'data' => new RefProgramKeahlianResource($refProgramKeahlian)
        ], 201);
    }

    // Menampilkan Program Keahlian Berdasarkan ID
    public function show(RefProgramKeahlian $refProgramKeahlian)
    {
        $refProgramKeahlian->load('kurikulum:ID_KURIKULUM,NAMA_KURIKULUM')
            ->loadCount([
                'konsentrasiKeahlian',
                'mapel',
            ]);

        return response()->json([
            'message' => 'Data Program Keahlian berhasil diambil',
            'data' => new RefProgramKeahlianResource($refProgramKeahlian)
        ], 200);
    }

    // Mengubah Program Keahlian
    public function update(UpdateRefProgramKeahlianRequest $request, RefProgramKeahlian $refProgramKeahlian)
    {
        $validated = $request->validated();

        $kurikulum = MstKurikulum::find($validated['ID_KURIKULUM']);

        if($kurikulum->STATUS_KURIKULUM !== 'Aktif') {
            return response()->json([
                'message' => 'Data Program Keahlian tidak bisa ditambahkan karena Kurikulum tidak aktif',
            ], 400);
        }

        $refProgramKeahlian->update($validated);
        $refProgramKeahlian->load('kurikulum:ID_KURIKULUM,NAMA_KURIKULUM')
            ->loadCount([
                'konsentrasiKeahlian',
                'mapel',
            ]);

        return response()->json([
            'message' => 'Data Program Keahlian berhasil diupdate',
            'data' => new RefProgramKeahlianResource($refProgramKeahlian)
        ], 200);
    }

    // Menghapus Program Keahlian
    public function destroy(RefProgramKeahlian $refProgramKeahlian)
    {
        $refProgramKeahlian->delete();

        return response()->json([
            'message' => 'Data Program Keahlian berhasil dihapus'
        ], 200);
    }

    // Mencari Program Keahlian
    public function search(Request $request)
    {
        $keyword = $request->keyword;

        $refProgramKeahlian = RefProgramKeahlian::with([
            'kurikulum:ID_KURIKULUM,NAMA_KURIKULUM'
        ])->withCount([
            'konsentrasiKeahlian as jumlah_konsentrasi',
            'mapel as jumlah_mapel'
        ])->when($keyword, function ($refProgramKeahlian) use ($keyword) {
            $refProgramKeahlian->where('NAMA_PROG_KEAHLIAN', 'like', '%' . $keyword . '%');
        })->orderBy('ID_PROG_KEAHLIAN', 'asc');

        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);
        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $refProgramKeahlian = $refProgramKeahlian->paginate($perPage)->appends($request->query());

        if ($refProgramKeahlian->isEmpty()) {
            return response()->json([
                'message' => 'Data Program Keahlian tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'message' => 'Data Program Keahlian ditemukan',
            'data' => RefProgramKeahlianResource::collection($refProgramKeahlian->getCollection()),
            'meta' => [
                'page' => $refProgramKeahlian->currentPage(),
                'pages' => $refProgramKeahlian->lastPage(),
                'per_page' => $refProgramKeahlian->perPage(),
                'total' => $refProgramKeahlian->total(),
            ],
        ], 200);
    }
}
