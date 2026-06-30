<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StoreRefTaRequest;
use App\Http\Requests\Kurikulum\UpdateRefTaRequest;
use App\Http\Resources\Kurikulum\RefTaResource;
use App\Models\Kurikulum\RefTa;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RefTaController extends Controller
{
    // Menampilkan Tahun Ajaran Aktif
    public function active()
    {
        $refTa = RefTa::where('IS_CURRENT', 1)->first();

        if (!$refTa) {
            return response()->json([
                'message' => 'Data Tahun Ajaran aktif tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'message' => 'Data Tahun Ajaran aktif berhasil diambil',
            'data' => new RefTaResource($refTa),
        ], 200);
    }

    // Menampilkan Daftar Tahun Ajaran
    public function index(Request $request)
    {
        $refTa = RefTa::query();

        if ($request->IS_CURRENT !== null) {
            $refTa->where('IS_CURRENT', $request->IS_CURRENT);
        }

        $refTa->orderBy('TA', 'desc');

        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);
        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $refTa = $refTa->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data Tahun Ajaran berhasil diambil',
            'data' => RefTaResource::collection($refTa->getCollection()),
            'meta' => [
                'page' => $refTa->currentPage(),
                'pages' => $refTa->lastPage(),
                'per_page' => $refTa->perPage(),
                'total' => $refTa->total(),
            ],
        ], 200);
    }

    // Menambah Tahun Ajaran Baru
    public function store(StoreRefTaRequest $request)
    {
        $validated = $request->validated();

        $refTa = DB::transaction(function () use ($validated) {
            if ($validated['IS_CURRENT']) {
                RefTa::where('IS_CURRENT', 1)->update(['IS_CURRENT' => 0]);
            }

            $validated['KODE_TA'] = $this->generateNextKodeTa();

            return RefTa::create($validated);
        });

        return response()->json([
            'message' => 'Tahun Ajaran berhasil dibuat',
            'data' => new RefTaResource($refTa),
        ], 201);
    }

    // Menampilkan Tahun Ajaran Berdasarkan ID
    public function show(RefTa $refTa)
    {
        return response()->json([
            'message' => 'Data Tahun Ajaran berhasil diambil',
            'data' => new RefTaResource($refTa),
        ], 200);
    }

    // Mengubah Data Tahun Ajaran
    public function update(UpdateRefTaRequest $request, RefTa $refTa)
    {
        $validated = $request->validated();

        DB::transaction(function () use ($validated, $refTa) {
            if ($validated['IS_CURRENT']) {
                RefTa::where('IS_CURRENT', 1)
                    ->where('KODE_TA', '!=', $refTa->KODE_TA)
                    ->update(['IS_CURRENT' => 0]);
            }

            $refTa->update($validated);
        });

        $refTa->refresh();

        return response()->json([
            'message' => 'Tahun Ajaran berhasil diperbarui',
            'data' => new RefTaResource($refTa),
        ], 200);
    }

    // Menghapus Data Tahun Ajaran
    public function destroy(RefTa $refTa)
    {
        if ($refTa->mapel()->exists()) {
            return response()->json([
                'message' => 'Data Tahun Ajaran tidak dapat dihapus karena masih digunakan oleh data Mata Pelajaran.'
            ], 422);
        }

        if ($refTa->siswa()->exists()) {
            return response()->json([
                'message' => 'Data Tahun Ajaran tidak dapat dihapus karena masih digunakan oleh data Siswa.'
            ], 422);
        }

        if ($refTa->pklSiswa()->exists()) {
            return response()->json([
                'message' => 'Data Tahun Ajaran tidak dapat dihapus karena masih digunakan oleh data PKL Siswa.'
            ], 422);
        }

        $refTa->delete();

        return response()->json([
            'message' => 'Data Tahun Ajaran berhasil dihapus',
        ], 200);
    }

    // Mencari Data Tahun Ajaran
    public function search(Request $request)
    {
        $keyword = $request->keyword;

        $refTa = RefTa::query();

        if ($request->IS_CURRENT !== null) {
            $refTa->where('IS_CURRENT', $request->IS_CURRENT);
        }

        $refTa->when($keyword, function ($refTa) use ($keyword) {
            $refTa->where(function ($query) use ($keyword) {
                $query->where('TA', 'like', '%' . $keyword . '%')
                    ->orWhere('SEMESTER', 'like', '%' . $keyword . '%');
            });
        });

        $refTa->orderBy('TA', 'desc');

        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);
        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $refTa = $refTa->paginate($perPage)->appends($request->query());

        if ($refTa->isEmpty()) {
            return response()->json([
                'message' => 'Data Tahun Ajaran tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'message' => 'Data Tahun Ajaran ditemukan',
            'data' => RefTaResource::collection($refTa->getCollection()),
            'meta' => [
                'page' => $refTa->currentPage(),
                'pages' => $refTa->lastPage(),
                'per_page' => $refTa->perPage(),
                'total' => $refTa->total(),
            ],
        ], 200);
    }

    private function generateNextKodeTa(): int
    {
        return ((int) (RefTa::max('KODE_TA') ?? 0)) + 1;
    }
}
