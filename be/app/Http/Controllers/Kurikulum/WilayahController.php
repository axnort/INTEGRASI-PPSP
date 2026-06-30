<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kesiswaan\FilterKecamatanRequest;
use App\Http\Requests\Kesiswaan\FilterKelurahanRequest;
use App\Http\Requests\Kesiswaan\FilterKotaKabRequest;
use App\Http\Resources\Kesiswaan\KecamatanResource;
use App\Http\Resources\Kesiswaan\KelurahanResource;
use App\Http\Resources\Kesiswaan\KotaKabupatenResource;
use App\Http\Resources\Kesiswaan\ProvinsiResource;
use App\Models\Kecamatan;
use App\Models\Kelurahan;
use App\Models\KotaKabupaten;
use App\Models\Provinsi;
use App\Responses\ApiResponse;

class WilayahController extends Controller
{
    public function provinsi()
    {
        $data = Provinsi::orderBy('NAMA_PROV')->get();

        return ApiResponse::success(ProvinsiResource::collection($data), 'Data provinsi berhasil diambil');
    }

    public function kotaKab(FilterKotaKabRequest $request)
    {
        $validated = $request->validated();

        $data = KotaKabupaten::where('ID_PROVINSI', $validated['ID_PROVINSI'])
            ->orderBy('NAMA_KOTA_KAB')
            ->get();

        return ApiResponse::success(KotaKabupatenResource::collection($data), 'Data kota/kabupaten berhasil diambil');
    }

    public function kecamatan(FilterKecamatanRequest $request)
    {
        $validated = $request->validated();

        $data = Kecamatan::where('ID_KOTA_KAB', $validated['ID_KOTA_KAB'])
            ->orderBy('NAMA_KEC')
            ->get();

        return ApiResponse::success(KecamatanResource::collection($data), 'Data kecamatan berhasil diambil');
    }

    public function kelurahan(FilterKelurahanRequest $request)
    {
        $validated = $request->validated();

        $data = Kelurahan::where('ID_KECAMATAN', $validated['ID_KECAMATAN'])
            ->orderBy('NAMA_KEL')
            ->get();

        return ApiResponse::success(KelurahanResource::collection($data), 'Data kelurahan berhasil diambil');
    }
}
