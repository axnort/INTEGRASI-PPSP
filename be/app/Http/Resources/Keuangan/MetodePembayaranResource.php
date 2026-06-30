<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MetodePembayaranResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_METODE_PEMBAYARAN' => $this->ID_METODE_PEMBAYARAN,
            'DESKRIPSI_METODE_PEMBAYARAN' => $this->DESKRIPSI_METODE_PEMBAYARAN,
            'IS_USED' => $this->trPembayarans()->exists(),
        ];
    }
}
