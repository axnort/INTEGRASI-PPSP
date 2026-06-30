<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MstKurikulumResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_KURIKULUM' => $this->ID_KURIKULUM,
            'NAMA_KURIKULUM' => $this->NAMA_KURIKULUM,
            'NO_SK_PENETAPAN' => $this->NO_SK_PENETAPAN,
            'STATUS_KURIKULUM' => $this->STATUS_KURIKULUM,
            'IS_DELETE' => $this->IS_DELETE,
            'jumlah_mapel' => $this->when(isset($this->jumlah_mapel), $this->jumlah_mapel),
            'jumlah_program_keahlian' => $this->when(isset($this->jumlah_program_keahlian), $this->jumlah_program_keahlian),
        ];
    }
}
