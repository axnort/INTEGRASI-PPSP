<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProvinsiResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_provinsi' => $this->ID_PROVINSI,
            'nama_prov' => $this->NAMA_PROV,
        ];
    }
}
