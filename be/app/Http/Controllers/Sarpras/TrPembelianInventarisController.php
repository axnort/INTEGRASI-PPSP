<?php

namespace App\Http\Controllers\Sarpras;

use App\Models\Sarpras\TrPembelianInventaris;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class TrPembelianInventarisController extends Controller
{
    public function index()
    {
        $data = TrPembelianInventaris::with(['refPembelian', 'inventaris'])->get();

        return response()->json($data);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'ID_REF_PEMBELIAN' => 'required|exists:ref_pembelian,ID_REF_PEMBELIAN',
            'LINK_NOTA_BELI_INV' => 'required|file|mimes:jpg,jpeg,png|max:2048',
            'TGL_PESAN_INV' => 'required|date',
        ]);

        $path = $request->file('LINK_NOTA_BELI_INV')->store('nota_pembelian', 'public');

        $nextId = ((int) DB::table('tr_pembelian_inventaris')->max('ID_PEMBELIAN')) + 1;

        $data = TrPembelianInventaris::create([
            'ID_PEMBELIAN' => $nextId,
            'ID_REF_PEMBELIAN' => $validated['ID_REF_PEMBELIAN'],
            'LINK_NOTA_BELI_INV' => $path,
            'TGL_PESAN_INV' => $validated['TGL_PESAN_INV'],
            'TGL_DATANG_INV' => null,
            'STATUS_PEMBELIAN' => 'Dalam Proses',
        ]);

        return response()->json([
            'message' => 'Transaksi pembelian inventaris berhasil ditambahkan',
            'data' => $data
        ], 201);
    }

    public function show($id)
    {
        $data = TrPembelianInventaris::with(['refPembelian', 'inventaris'])->findOrFail($id);

        return response()->json($data);
    }

    public function update(Request $request, $id)
    {
        $data = TrPembelianInventaris::findOrFail($id);

        $validated = $request->validate([
            'ID_REF_PEMBELIAN' => 'sometimes|required|exists:ref_pembelian,ID_REF_PEMBELIAN',
            'LINK_NOTA_BELI_INV' => 'sometimes|file|mimes:jpg,jpeg,png|max:2048',
            'TGL_PESAN_INV' => 'sometimes|required|date',
            'TGL_DATANG_INV' => 'nullable|date',
        ]);

        if ($request->hasFile('LINK_NOTA_BELI_INV')) {
            if ($data->LINK_NOTA_BELI_INV && Storage::disk('public')->exists($data->LINK_NOTA_BELI_INV)) {
                Storage::disk('public')->delete($data->LINK_NOTA_BELI_INV);
            }

            $validated['LINK_NOTA_BELI_INV'] = $request->file('LINK_NOTA_BELI_INV')->store('nota_pembelian', 'public');
        }

        if (!empty($validated['TGL_DATANG_INV'])) {
            $validated['STATUS_PEMBELIAN'] = 'Diterima';
        } else {
            $validated['STATUS_PEMBELIAN'] = 'Dalam Proses';
        }

        $data->update($validated);

        return response()->json([
            'message' => 'Transaksi pembelian inventaris berhasil diupdate',
            'data' => $data
        ]);
    }

    public function destroy($id)
    {
        $data = TrPembelianInventaris::findOrFail($id);

        if ($data->LINK_NOTA_BELI_INV && Storage::disk('public')->exists($data->LINK_NOTA_BELI_INV)) {
            Storage::disk('public')->delete($data->LINK_NOTA_BELI_INV);
        }

        $data->delete();

        return response()->json([
            'message' => 'Transaksi pembelian inventaris berhasil dihapus'
        ]);
    }
}

