<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MstKriteriaKetuntasanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_KKTP' => $this->ID_KKTP,
            'ID_ATP' => $this->ID_ATP,
            'INTERVAL_NILAI' => $this->INTERVAL_NILAI,
            'BATAS_BAWAH' => $this->BATAS_BAWAH,
            'BATAS_ATAS' => $this->BATAS_ATAS,
            'DESKRIPSI_INTERVAL' => $this->DESKRIPSI_INTERVAL,
            'JUDUL_KKTP' => $this->JUDUL_KKTP,
            'STATUS_KKTP' => $this->STATUS_KKTP,
            'IS_DELETE' => $this->IS_DELETE,
            'ID_MODUL_AJAR' => $this->ID_MODUL_AJAR,
            'atp' => $this->whenLoaded('atp'),
            'moduls' => $this->whenLoaded('moduls'),
        ];
    }
}
