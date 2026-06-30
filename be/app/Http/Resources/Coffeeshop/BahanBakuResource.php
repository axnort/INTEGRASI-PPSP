<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BahanBakuResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_bahan_baku' => $this->ID_BAHAN_BAKU,
            'nama_bahan' => $this->NAMA_BAHAN,
            'kuantiti_stok_bahan' => $this->KUANTITI_STOK_BAHAN,
            'harga_beli' => $this->HARGA_BELI,
            'satuan_bahan_baku' => $this->SATUAN_BAHAN_BAKU,
        ];
    }
}
