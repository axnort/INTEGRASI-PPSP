<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class KotaKabupatenResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_kota_kab' => $this->ID_KOTA_KAB,
            'id_provinsi' => $this->ID_PROVINSI,
            'nama_kota_kab' => $this->NAMA_KOTA_KAB,
        ];
    }
}
