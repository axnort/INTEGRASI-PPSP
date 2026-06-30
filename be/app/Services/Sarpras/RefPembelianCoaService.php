<?php

namespace App\Services\Sarpras;

use App\Models\Sarpras\RefPembelian;

class RefPembelianCoaService
{
    public function all()
    {
        return RefPembelian::with('coa')->get();
    }

    public function byId($id)
    {
        return RefPembelian::with('coa')->findOrFail($id);
    }
}
