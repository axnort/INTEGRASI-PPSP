<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class KelurahanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_kelurahan' => $this->ID_KELURAHAN,
            'id_kecamatan' => $this->ID_KECAMATAN,
            'nama_kel' => $this->NAMA_KEL,
        ];
    }
}
