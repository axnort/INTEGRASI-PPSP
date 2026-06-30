<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Resources\Coffeeshop\DtPromoCollection;
use App\Http\Resources\Coffeeshop\DtPromoResource;
use App\Http\Requests\Coffeeshop\StoreDtPromoRequest;
use App\Http\Requests\Coffeeshop\UpdateDtPromoRequest;
use App\Models\DtPromo;

class DtPromoController extends Controller
{
    // 🔵 GET ALL (dengan relasi)
    public function index()
    {
        $data = DtPromo::with(['promo', 'menu'])->get();

        return (new DtPromoCollection($data))->response();
    }

    // 🔵 CREATE
    public function store(StoreDtPromoRequest $request)
    {
        $dtPromo = DtPromo::create($request->all());

        return (new DtPromoResource($dtPromo))
            ->additional([
                'message' => 'Detail promo berhasil ditambahkan',
            ])
            ->response()
            ->setStatusCode(201);
    }

    // 🔵 GET BY ID
    public function show($id)
    {
        $dtPromo = DtPromo::with(['promo', 'menu'])->find($id);

        if (!$dtPromo) {
            return response()->json([
                'message' => 'Detail promo tidak ditemukan'
            ], 404);
        }

        return (new DtPromoResource($dtPromo))->response();
    }

    // 🔵 UPDATE
    public function update(UpdateDtPromoRequest $request, $id)
    {
        $dtPromo = DtPromo::find($id);

        if (!$dtPromo) {
            return response()->json([
                'message' => 'Detail promo tidak ditemukan'
            ], 404);
        }

        $dtPromo->update($request->all());

        return (new DtPromoResource($dtPromo))
            ->additional([
                'message' => 'Detail promo berhasil diupdate',
            ])
            ->response();
    }

    // 🔵 DELETE
    public function destroy($id)
    {
        $dtPromo = DtPromo::find($id);

        if (!$dtPromo) {
            return response()->json([
                'message' => 'Detail promo tidak ditemukan'
            ], 404);
        }

        $dtPromo->delete();

        return response()->json([
            'message' => 'Detail promo berhasil dihapus'
        ], 200);
    }
}
