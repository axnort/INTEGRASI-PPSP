<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class KecamatanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_kecamatan' => $this->ID_KECAMATAN,
            'id_kota_kab' => $this->ID_KOTA_KAB,
            'nama_kec' => $this->NAMA_KEC,
        ];
    }
}
