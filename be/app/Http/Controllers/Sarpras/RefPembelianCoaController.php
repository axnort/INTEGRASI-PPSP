<?php

namespace App\Http\Controllers\Sarpras;

use App\Services\Sarpras\RefPembelianCoaService;

class RefPembelianCoaController extends Controller
{
    public function __construct(private RefPembelianCoaService $service)
    {
    }

    public function index()
    {
        return response()->json($this->service->all());
    }

    public function show($id)
    {
        return response()->json($this->service->byId($id));
    }
}

