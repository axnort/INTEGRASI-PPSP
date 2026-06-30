<?php

namespace App\Http\Controllers\Sarpras;

use App\Models\Sarpras\RefKategoriBarang;
use App\Models\Sarpras\MstInventaris;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class RefKategoriBarangController extends Controller
{
    public function index(Request $request)
    {
        $query = RefKategoriBarang::where('IS_DELETE', 0);

        // Search
        if ($request->filled('search')) {
            $kw = $request->search;
            $query->where(function ($q) use ($kw) {
                $q->where('NAMA_KAT_BARANG', 'like', "%{$kw}%")
                  ->orWhere('ID_KAT_BARANG', $kw);
            });
        }

        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $request->validate([
            'NAMA_KAT_BARANG' => 'required|string|max:100',
        ]);

        // Cek duplikat (yang belum dihapus)
        if (RefKategoriBarang::whereRaw('LOWER(NAMA_KAT_BARANG) = ?', [strtolower($request->NAMA_KAT_BARANG)])
            ->where('IS_DELETE', 0)
            ->exists()) {
            return response()->json(['message' => 'Nama kategori sudah ada.'], 422);
        }

        $nextId = ((int) RefKategoriBarang::max('ID_KAT_BARANG')) + 1;

        $data = RefKategoriBarang::create([
            'ID_KAT_BARANG' => $nextId,
            'NAMA_KAT_BARANG' => $request->NAMA_KAT_BARANG,
            'IS_DELETE' => 0
        ]);

        return response()->json([
            'message' => 'Kategori berhasil ditambahkan',
            'data' => $data
        ], 201);
    }

    public function show($id)
    {
        $data = RefKategoriBarang::where('ID_KAT_BARANG', $id)
            ->where('IS_DELETE', 0)
            ->firstOrFail();

        return response()->json($data);
    }

    public function update(Request $request, $id)
    {
        $data = RefKategoriBarang::where('ID_KAT_BARANG', $id)
            ->where('IS_DELETE', 0)
            ->firstOrFail();

        $request->validate([
            'NAMA_KAT_BARANG' => 'required|string|max:100'
        ]);

        // Cek duplikat selain diri sendiri
        if (RefKategoriBarang::whereRaw('LOWER(NAMA_KAT_BARANG) = ?', [strtolower($request->NAMA_KAT_BARANG)])
            ->where('ID_KAT_BARANG', '!=', $id)
            ->where('IS_DELETE', 0)
            ->exists()) {
            return response()->json(['message' => 'Nama kategori sudah ada.'], 422);
        }

        $data->update([
            'NAMA_KAT_BARANG' => $request->NAMA_KAT_BARANG
        ]);

        return response()->json([
            'message' => 'Kategori berhasil diupdate',
            'data' => $data
        ]);
    }

    public function destroy($id)
    {
        $data = RefKategoriBarang::where('ID_KAT_BARANG', $id)
            ->where('IS_DELETE', 0)
            ->firstOrFail();

        // Cek apakah masih dipakai
        if (MstInventaris::where('ID_KAT_BARANG', $id)
            ->where('IS_DELETE', 0)
            ->exists()) {
            return response()->json([
                'message' => 'Kategori sedang digunakan oleh inventaris, tidak dapat dihapus.'
            ], 422);
        }

        // Soft delete manual
        $data->update([
            'IS_DELETE' => 1
        ]);

        return response()->json([
            'message' => 'Kategori berhasil dihapus'
        ]);
    }
}

