<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ReferensiPrestasiResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_ref_prestasi' => $this->ID_REF_PRESTASI,
            'id_kategori_prestasi' => $this->kategoriPrestasi?->ID_REF_KAT_PRESTASI,
            'nama_prestasi' => $this->NAMA_PRESTASI,
            'poin_prestasi' => $this->POIN_PRESTASI,
            'jenis_prestasi' => $this->JENIS_PRESTASI,
            'kategori_prestasi' => $this->whenLoaded('kategoriPrestasi', fn () => [
                'id_kategori_prestasi' => $this->kategoriPrestasi?->ID_REF_KAT_PRESTASI,
                'jenis_prestasi' => $this->kategoriPrestasi?->NAMA_KAT_PRESTASI,
            ]),
        ];
    }
}
