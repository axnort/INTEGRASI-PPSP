<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class JabatanResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id_jabatan' => $this->ID_JABATAN,
            'deskripsi_jabatan' => $this->DESKRIPSI_JABATAN,
            'is_valid_jabatan' => $this->IS_VALID_JABATAN,
            'si_menu' => SiMenuResource::collection($this->whenLoaded('si_menu')),
            'pivot' => $this->pivot ? [
                'no_sk_jabatan' => $this->pivot->NO_SK_JABATAN,
                'tgl_mulai_jabatan' => $this->pivot->TGL_MULAI_JABATAN,
                'tgl_selesai_jabatan' => $this->pivot->TGL_SELESAI_JABATAN,
            ] : null,
        ];
    }
}
