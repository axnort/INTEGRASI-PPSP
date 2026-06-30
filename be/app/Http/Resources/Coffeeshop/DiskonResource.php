<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DiskonResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_diskon' => $this->ID_DISKON,
            'nama_diskon' => $this->NAMA_DISKON,
            'persen_diskon' => $this->PERSEN_DISKON,
            'status_diskon' => $this->STATUS_DISKON,
            'tgl_mulai_diskon' => optional($this->TGL_MULAI_DISKON)->format('Y-m-d H:i:s'),
            'tgl_selesai_diskon' => optional($this->TGL_SELESAI_DISKON)->format('Y-m-d H:i:s'),
        ];
    }
}
