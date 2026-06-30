<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DtResepResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_dt_resep' => $this->ID_DT_RESEP,
            'id_menu_coffeeshop' => $this->ID_MENU_COFFEESHOP,
            'menu' => $this->menu?->NAMA_MENU_COFFEESHOP,
            'id_bahan_baku' => $this->ID_BAHAN_BAKU,
            'nama_bahan_baku' => $this->bahanBaku?->NAMA_BAHAN,
            'bahan_baku_nonaktif' => (bool) ($this->bahanBaku?->IS_DELETE ?? false),
            'kuantiti' => $this->KUANTITI_BAHAN_RESEP,
            'satuan' => $this->SATUAN_BAHAN_RESEP,
        ];
    }
}
