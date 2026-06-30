<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class JenisTarifResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_JENIS_TARIF' => $this->ID_JENIS_TARIF,
            'DESKRIPSI_JENIS_TARIF' => $this->DESKRIPSI_JENIS_TARIF,
            'IS_USED' => $this->masterTarifs()->exists(),
        ];
    }
}
