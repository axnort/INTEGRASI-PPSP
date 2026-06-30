<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class KegiatanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_KEGIATAN'        => $this->ID_KEGIATAN,
            'KODE_KEGIATAN'      => (string) $this->KODE_KEGIATAN,
            'MST_ID_KEGIATAN'    => $this->MST_ID_KEGIATAN,
            'DESKRIPSI_KEGIATAN' => $this->DESKRIPSI_KEGIATAN,
            'IS_DELETE'          => $this->IS_DELETE,

            'parent' => $this->whenLoaded('parent', fn () => [
                'ID_KEGIATAN'        => $this->parent->ID_KEGIATAN,
                'KODE_KEGIATAN'      => isset($this->parent->KODE_KEGIATAN) ? (string) $this->parent->KODE_KEGIATAN : null,
                'DESKRIPSI_KEGIATAN' => $this->parent->DESKRIPSI_KEGIATAN,
            ]),

            'children' => KegiatanResource::collection($this->whenLoaded('children')),
        ];
    }
}
