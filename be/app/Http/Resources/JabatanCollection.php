<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\ResourceCollection;

class JabatanCollection extends ResourceCollection
{
    /**
     * Transform the resource collection into an array.
     *
     * @return array<int|string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'jabatan' => $this->collection->map(function ($item) {
                return [
                    'id_jabatan' => $item->ID_JABATAN,
                    'deskripsi_jabatan' => $item->DESKRIPSI_JABATAN,
                    'is_valid_jabatan' => $item->IS_VALID_JABATAN,
                    'si_menu' => SiMenuResource::collection($item->si_menu),
                ];
            })->all(),
        ];
    }
}
