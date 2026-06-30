<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StoreGuruMapelRequest;
use App\Http\Requests\Kurikulum\UpdateGuruMapelRequest;
use App\Http\Resources\Kurikulum\GuruMapelResource;
use App\Models\Kurikulum\GuruMapel;
use Illuminate\Http\Request;

class GuruMapelController extends Controller
{
    // Menampilkan Daftar Guru Mapel
    public function index(Request $request)
    {
        $guruMapel = GuruMapel::with([
            'karyawan',
            'mapel.programKeahlian',
            'mapel.tingkat',
            'mapel.tahunAjaran'
        ]);

        if ($request->boolean('by_guru')) {
            $user = $request->user();

            if (!$user) {
                return response()->json([
                    'message' => 'Unauthorized',
                    'data' => [],
                ], 401);
            }

            $guruMapel->where('NIP_KARYAWAN', $user->NIP_KARYAWAN);
        }

        if ($request->NIP_KARYAWAN) {
            $guruMapel->where('NIP_KARYAWAN', $request->NIP_KARYAWAN);
        }

        if ($request->KODE_MAPEL) {
            $guruMapel->where('KODE_MAPEL', $request->KODE_MAPEL);
        }

        $guruMapel = $guruMapel->get();

        return response()->json([
            'message' => 'Data Guru Mapel berhasil diambil',
            'data' => GuruMapelResource::collection($guruMapel),
        ], 200);
    }

    // Yang Bawah keknya ga kepakai
    // Menambah Data Guru Mapel
    public function store(StoreGuruMapelRequest $request)
    {
        $validated = $request->validated();

        $guruMapel = GuruMapel::create($validated);
        $guruMapel->load(['karyawan', 'mapel.programKeahlian', 'mapel.tingkat', 'mapel.tahunAjaran', 'atp']);

        return response()->json([
            'message' => 'Data Guru Mapel berhasil ditambahkan',
            'data' => new GuruMapelResource($guruMapel),
        ], 201);
    }

    // Menampilkan Data Guru Mapel Berdasarkan ID
    public function show(GuruMapel $guruMapel)
    {
        $guruMapel->load([
            'karyawan',
            'mapel.programKeahlian',
            'mapel.tingkat',
            'mapel.tahunAjaran',
            'atp'
        ]);

        return response()->json([
            'message' => 'Data Guru Mapel berhasil diambil',
            'data' => new GuruMapelResource($guruMapel),
        ], 200);
    }

    // Mengubah Data Guru Mapel
    public function update(UpdateGuruMapelRequest $request, GuruMapel $guruMapel)
    {
        $validated = $request->validated();

        $guruMapel->update($validated);
        $guruMapel->load(['karyawan', 'mapel.programKeahlian', 'mapel.tingkat', 'mapel.tahunAjaran', 'atp']);

        return response()->json([
            'message' => 'Data Guru Mapel berhasil diupdate',
            'data' => new GuruMapelResource($guruMapel),
        ], 200);
    }

    // Menghapus Data Guru Mapel
    public function destroy(GuruMapel $guruMapel)
    {
        $guruMapel->delete();

        return response()->json([
            'message' => 'Data Guru Mapel berhasil dihapus'
        ], 200);
    }

    // Mencari Data Guru Mapel
    public function search(Request $request)
    {
        $keyword = $request->keyword;

        $guruMapel = GuruMapel::with([
            'karyawan',
            'mapel.programKeahlian',
            'mapel.tingkat',
            'mapel.tahunAjaran'
        ])
            ->where(function ($query) use ($keyword) {
                $query->where('NIP_KARYAWAN', 'like', '%' . $keyword . '%')
                    ->orWhere('KODE_MAPEL', 'like', "%" . $keyword . "%");
            })
            ->get();

        if ($guruMapel->isEmpty()) {
            return response()->json([
                'message' => 'Data tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'message' => 'Data ditemukan',
            'data' => GuruMapelResource::collection($guruMapel),
        ], 200);
    }
}
