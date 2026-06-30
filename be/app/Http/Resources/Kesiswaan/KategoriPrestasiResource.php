<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class KategoriPrestasiResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_kategori_prestasi' => $this->ID_REF_KAT_PRESTASI,
            'jenis_prestasi' => $this->NAMA_KAT_PRESTASI,
        ];
    }
}
