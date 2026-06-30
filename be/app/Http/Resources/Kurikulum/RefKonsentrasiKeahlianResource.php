<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RefKonsentrasiKeahlianResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_KONSENTRASI_KEAHLIAN' => $this->ID_KONSENTRASI_KEAHLIAN,
            'ID_PROG_KEAHLIAN' => $this->ID_PROG_KEAHLIAN,
            'NAMA_KONSENTRASI_KEAHLIAN' => $this->NAMA_KONSENTRASI_KEAHLIAN,
            'jumlah_mapel' => $this->jumlah_mapel ?? null,
            'programKeahlian' => $this->whenLoaded('programKeahlian'),
            'program_keahlian' => $this->whenLoaded('programKeahlian'),
            'mapel' => $this->whenLoaded('mapel'),
        ];
    }
}
