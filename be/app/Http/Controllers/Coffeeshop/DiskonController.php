<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Resources\Coffeeshop\DiskonCollection;
use App\Http\Resources\Coffeeshop\DiskonResource;
use App\Http\Requests\Coffeeshop\StoreDiskonRequest;
use App\Http\Requests\Coffeeshop\UpdateDiskonRequest;
use App\Models\Diskon;

class DiskonController extends Controller
{
    // 🔵 GET ALL
    public function index()
    {
        return (new DiskonCollection(Diskon::all()))->response();
    }

    // 🔵 CREATE
    public function store(StoreDiskonRequest $request)
    {
        $diskon = Diskon::create($request->all());

        return (new DiskonResource($diskon))
            ->additional([
                'message' => 'Diskon berhasil ditambahkan',
            ])
            ->response()
            ->setStatusCode(201);
    }

    // 🔵 GET BY ID
    public function show($id)
    {
        $diskon = Diskon::find($id);

        if (!$diskon) {
            return response()->json([
                'message' => 'Diskon tidak ditemukan'
            ], 404);
        }

        return (new DiskonResource($diskon))->response();
    }

    // 🔵 UPDATE
    public function update(UpdateDiskonRequest $request, $id)
    {
        $diskon = Diskon::find($id);

        if (!$diskon) {
            return response()->json([
                'message' => 'Diskon tidak ditemukan'
            ], 404);
        }

        $diskon->update($request->all());

        return (new DiskonResource($diskon))
            ->additional([
                'message' => 'Diskon berhasil diupdate',
            ])
            ->response();
    }

    // 🔵 DELETE
    public function destroy($id)
    {
        $diskon = Diskon::find($id);

        if (!$diskon) {
            return response()->json([
                'message' => 'Diskon tidak ditemukan'
            ], 404);
        }

        $diskon->delete();

        return response()->json([
            'message' => 'Diskon berhasil dihapus'
        ], 200);
    }
}
