<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MstProsemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_PROSEM' => $this->ID_PROSEM,
            'ID_PROTA' => $this->ID_PROTA,
            'SEMESTER' => $this->SEMESTER_PROSEM,
            'ALOKASI_SEMESTER' => $this->ALOKASI_SEMESTER,
            'ALOKASI_BULAN' => $this->ALOKASI_BULAN,
            'ALOKASI_MINGGU' => $this->ALOKASI_MINGGU,
            'NIP_VALIDATOR_PROSEM' => $this->NIP_VALIDATOR_PROSEM,
            'STATUS_PROSEM' => $this->STATUS_PROSEM,
            'jadwal_prosem' => $this->jadwal_prosem,
            'prota' => $this->whenLoaded('prota'),
            'atp' => $this->atp,
            'mapel' => $this->mapel,
        ];
    }
}
