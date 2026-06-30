<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;

use App\Http\Resources\Kesiswaan\TahunAjaranResource;
use App\Models\TahunAjaran;
use App\Responses\ApiResponse;

class TahunAjaranController extends Controller
{
    public function index()
    {
        $data = TahunAjaran::orderByDesc('KODE_TA')->get();

        return ApiResponse::success(TahunAjaranResource::collection($data), 'Data tahun ajaran berhasil diambil');
    }
}
