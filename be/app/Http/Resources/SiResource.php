<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SiResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id_si' => $this->ID_SI,
            'nama_si' => $this->NAMA_SI,
            'deskripsi_si' => $this->DESKRIPSI_SI,
            'si_menu' => SiMenuResource::collection($this->whenLoaded('si_menu')),
        ];
    }
}
