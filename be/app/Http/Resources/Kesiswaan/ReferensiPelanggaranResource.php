<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ReferensiPelanggaranResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_ref_pelanggaran' => $this->ID_REF_PELANGGARAN,
            'id_kategori_pelanggaran' => $this->kategoriPelanggaran?->ID_REF_KAT_PELANGGARAN,
            'nama_pelanggaran' => $this->NAMA_PELANGGARAN,
            'poin_pelanggaran' => $this->POIN_PELANGGARAN,
            'jenis_pelanggaran' => $this->JENIS_PELANGGARAN,
            'kategori_pelanggaran' => $this->whenLoaded('kategoriPelanggaran', fn () => [
                'id_kategori_pelanggaran' => $this->kategoriPelanggaran?->ID_REF_KAT_PELANGGARAN,
                'jenis_pelanggaran' => $this->kategoriPelanggaran?->NAMA_KAT_PELANGGARAN,
            ]),
        ];
    }
}
