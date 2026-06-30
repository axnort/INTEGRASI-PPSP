<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TarifResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_ref_tarif' => $this->ID_REF_TARIF,
            'ID_JENIS_TARIF' => $this->ID_JENIS_TARIF,
            'DESKRIPSI_JENIS_TARIF' => $this->whenLoaded('jenisTarif', fn() => $this->jenisTarif->DESKRIPSI_JENIS_TARIF),
            'ID_TA_ANGGARAN' => $this->ID_TA_ANGGARAN,
            'DESKRIPSI_TAHUN_ANGGARAN' => $this->whenLoaded('tahunAnggaran', fn() => $this->tahunAnggaran->DESKRIPSI_TAHUN_ANGGARAN),
            'NOMINAL' => $this->NOMINAL,
            'DESKRIPSI_TARIF' => $this->DESKRIPSI_TARIF,
            'TGL_PENETAPAN' => $this->TGL_PENETAPAN,
        ];
    }
}
