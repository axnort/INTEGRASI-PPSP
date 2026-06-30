<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SiMenuResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id_si_role_menu' => $this->ID_SI_ROLE_MENU,
            'nama_menu' => $this->NAMA_MENU,
            'deskripsi_menu' => $this->DESKRIPSI_MENU,
            'id_si' => $this->ID_SI,
            'si' => new SiResource($this->whenLoaded('si')),
        ];
    }
}
