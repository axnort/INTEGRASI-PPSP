<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RefProgramKeahlianResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_PROG_KEAHLIAN' => $this->ID_PROG_KEAHLIAN,
            'ID_KURIKULUM' => $this->ID_KURIKULUM,
            'NAMA_PROG_KEAHLIAN' => $this->NAMA_PROG_KEAHLIAN,
            'jumlah_konsentrasi' => $this->jumlah_konsentrasi ?? $this->konsentrasi_keahlian_count ?? null,
            'jumlah_mapel' => $this->jumlah_mapel ?? $this->mapel_count ?? null,
            'kurikulum' => $this->whenLoaded('kurikulum'),
            'konsentrasiKeahlian' => $this->whenLoaded('konsentrasiKeahlian'),
            'konsentrasi_keahlian' => $this->whenLoaded('konsentrasiKeahlian'),
            'mapel' => $this->whenLoaded('mapel'),
        ];
    }
}
