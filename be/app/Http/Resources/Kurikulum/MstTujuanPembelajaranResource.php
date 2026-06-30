<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MstTujuanPembelajaranResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_TUJUAN_PEMB' => $this->ID_TUJUAN_PEMB,
            'ID_CAP_PEMB' => $this->ID_CAP_PEMB,
            'DESKRIPSI_TUJUAN_PEMB' => $this->DESKRIPSI_TUJUAN_PEMB,
            'IS_DELETE' => $this->IS_DELETE,
            'capaianPembelajaran' => $this->whenLoaded('capaianPembelajaran'),
            'capaian_pembelajaran' => $this->whenLoaded('capaianPembelajaran'),
        ];
    }
}
