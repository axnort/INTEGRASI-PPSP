<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RefJenisTagihanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_JENIS_TAGIHAN' => $this->ID_JENIS_TAGIHAN,
            'DESKRIPSI_JENIS_TAGIHAN' => $this->DESKRIPSI_JENIS_TAGIHAN,
            'IS_USED' => $this->tagihanSiswas()->exists(),
        ];
    }
}
