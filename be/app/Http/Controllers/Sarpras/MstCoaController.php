<?php

namespace App\Http\Controllers\Sarpras;

use App\Models\Sarpras\MstCoa;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class MstCoaController extends Controller
{
    public function index()
    {
        return response()->json(MstCoa::all());
    }

    public function store(Request $request)
    {
        $data = MstCoa::create($request->all());

        return response()->json([
            'message' => 'Data COA berhasil ditambahkan',
            'data' => $data
        ], 201);
    }

    public function show($id)
    {
        $data = MstCoa::findOrFail($id);
        return response()->json($data);
    }

    public function update(Request $request, $id)
    {
        $data = MstCoa::findOrFail($id);
        $data->update($request->all());

        return response()->json([
            'message' => 'Data COA berhasil diupdate',
            'data' => $data
        ]);
    }

    public function destroy($id)
    {
        $data = MstCoa::findOrFail($id);
        $data->delete();

        return response()->json([
            'message' => 'Data COA berhasil dihapus'
        ]);
    }
}

