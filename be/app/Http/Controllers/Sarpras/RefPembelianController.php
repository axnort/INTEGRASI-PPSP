<?php

namespace App\Http\Controllers\Sarpras;

use App\Models\Sarpras\RefPembelian;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class RefPembelianController extends Controller
{
    public function index()
    {
        return response()->json(RefPembelian::all());
    }

    public function store(Request $request)
    {
        $nextId = ((int) RefPembelian::max('ID_REF_PEMBELIAN')) + 1;

        $data = RefPembelian::create([
            'ID_REF_PEMBELIAN'     => $nextId,
            'DESKRIPSI_PEMBELIAN'  => $request->DESKRIPSI_PEMBELIAN,
            'KODE_COA'             => $request->KODE_COA,
        ]);

        return response()->json([
            'message' => 'Referensi pembelian berhasil ditambahkan',
            'data' => $data
        ], 201);
    }

    public function show($id)
    {
        $data = RefPembelian::findOrFail($id);
        return response()->json($data);
    }

    public function update(Request $request, $id)
    {
        $data = RefPembelian::findOrFail($id);
        $data->update($request->all());

        return response()->json([
            'message' => 'Referensi pembelian berhasil diupdate',
            'data' => $data
        ]);
    }

    public function destroy($id)
    {
        $data = RefPembelian::findOrFail($id);
        $data->delete();

        return response()->json([
            'message' => 'Referensi pembelian berhasil dihapus'
        ]);
    }
}

