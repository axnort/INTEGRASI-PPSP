<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class KategoriPelanggaranResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_kategori_pelanggaran' => $this->ID_REF_KAT_PELANGGARAN,
            'jenis_pelanggaran' => $this->NAMA_KAT_PELANGGARAN,
        ];
    }
}
