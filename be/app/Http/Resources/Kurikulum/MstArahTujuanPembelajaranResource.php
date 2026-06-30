<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MstArahTujuanPembelajaranResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_ATP' => $this->ID_ATP,
            'ID_TUJUAN_PEMB' => $this->ID_TUJUAN_PEMB,
            'ID_GURU_MAPEL' => $this->ID_GURU_MAPEL,
            'DESKRIPSI_ATP' => $this->DESKRIPSI_ATP,
            'IS_DELETE' => $this->IS_DELETE,
            'tujuanPembelajaran' => $this->whenLoaded('tujuanPembelajaran'),
            'tujuan_pembelajaran' => $this->whenLoaded('tujuanPembelajaran'),
            'guru' => $this->whenLoaded('guru'),
            'mapel' => $this->whenLoaded('guru', fn () => $this->guru?->mapel),
        ];
    }
}
