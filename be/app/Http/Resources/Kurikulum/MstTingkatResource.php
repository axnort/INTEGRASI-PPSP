<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MstTingkatResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_TINGKAT' => $this->ID_TINGKAT,
            'NAMA_TINGKATAN' => $this->NAMA_TINGKATAN,
            'IS_DELETE' => $this->IS_DELETE,
            'kelas' => $this->whenLoaded('kelas'),
        ];
    }
}
