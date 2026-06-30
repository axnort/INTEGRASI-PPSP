<?php

namespace App\Http\Controllers\Sarpras;

use App\Models\Karyawan as MstKaryawan;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class MstKaryawanController extends Controller
{
    public function index()
    {
        return response()->json(MstKaryawan::all());
    }

    public function store(Request $request)
    {
        $data = MstKaryawan::create($request->all());

        return response()->json([
            'message' => 'Data karyawan berhasil ditambahkan',
            'data' => $data
        ], 201);
    }

    public function show($id)
    {
        $data = MstKaryawan::findOrFail($id);
        return response()->json($data);
    }

    public function update(Request $request, $id)
    {
        $data = MstKaryawan::findOrFail($id);
        $data->update($request->all());

        return response()->json([
            'message' => 'Data karyawan berhasil diupdate',
            'data' => $data
        ]);
    }

    public function destroy($id)
    {
        $data = MstKaryawan::findOrFail($id);
        $data->delete();

        return response()->json([
            'message' => 'Data karyawan berhasil dihapus'
        ]);
    }
}

