<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;

use App\Models\ProgramKeahlian;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;

class ProgramKeahlianController extends Controller
{
    public function index(): JsonResponse
    {
        $data = ProgramKeahlian::query()
            ->orderBy('NAMA_PROG_KEAHLIAN')
            ->get(['ID_PROG_KEAHLIAN', 'NAMA_PROG_KEAHLIAN']);

        return ApiResponse::success($data, 'Data program keahlian berhasil dimuat');
    }
}
