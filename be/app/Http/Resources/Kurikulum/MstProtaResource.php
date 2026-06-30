<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MstProtaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_PROTA' => $this->ID_PROTA,
            'ID_ATP' => $this->ID_ATP,
            'NAMA_MAPEL' => $this->NAMA_MAPEL,
            'POKOK_MATERI' => $this->POKOK_MATERI,
            'ALOKASI_JP' => $this->ALOKASI_JP,
            'ALOKASI_TA' => $this->ALOKASI_TA,
            'NIP_VALIDATOR_PROTA' => $this->NIP_VALIDATOR_PROTA,
            'STATUS_PROTA' => $this->STATUS_PROTA,
            'IS_DELETE' => $this->IS_DELETE,
            'atp' => $this->whenLoaded('atp'),
            'mapel' => $this->mapel,
        ];
    }
}
