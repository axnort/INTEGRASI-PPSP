<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TahunAnggaranResource extends JsonResource
{
    public function toArray(Request $request)
    {
        return [
            'id' => $this->ID_TA_ANGGARAN,
            'tahun' => $this->DESKRIPSI_TAHUN_ANGGARAN,
            'is_current' => (bool) $this->IS_CURRENT,
            'is_used' => $this->programKerjas()->exists() || $this->tarifs()->exists(),
        ];
    }
}
