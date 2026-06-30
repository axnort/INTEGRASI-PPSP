<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MapelResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'KODE_MAPEL' => $this->KODE_MAPEL,
            'ID_TINGKAT' => $this->ID_TINGKAT,
            'ID_KURIKULUM' => $this->ID_KURIKULUM,
            'ID_PROG_KEAHLIAN' => $this->ID_PROG_KEAHLIAN,
            'ID_KONSENTRASI_KEAHLIAN' => $this->ID_KONSENTRASI_KEAHLIAN,
            'KODE_TA' => $this->KODE_TA,
            'KATEGORI_KEJURUAN' => $this->KATEGORI_KEJURUAN,
            'NAMA_MAPEL' => $this->NAMA_MAPEL,
            'JP' => $this->JP,
            'TOTAL_JP' => $this->TOTAL_JP,
            'FASE' => $this->FASE,
            'IS_DELETE' => $this->IS_DELETE,
            'tingkat' => $this->whenLoaded('tingkat'),
            'kurikulum' => $this->whenLoaded('kurikulum'),
            'programKeahlian' => $this->whenLoaded('programKeahlian'),
            'konsentrasiKeahlian' => $this->whenLoaded('konsentrasiKeahlian'),
            'tahunAjaran' => $this->whenLoaded('tahunAjaran'),
        ];
    }
}
