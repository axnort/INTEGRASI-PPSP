<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MstCapaianPembelajaranResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_CAP_PEMB' => $this->ID_CAP_PEMB,
            'DESKRIPSI_CAP_PEMB' => $this->DESKRIPSI_CAP_PEMB,
            'ELEMEN_CAP_PEMB' => $this->ELEMEN_CAP_PEMB,
            'IS_DELETE' => $this->IS_DELETE,
        ];
    }
}
