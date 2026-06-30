<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SumberDanaTreeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_REF_DANA' => $this->ID_REF_DANA,
            'KODE_SUMBER_DANA' => isset($this->KODE_SUMBER_DANA) ? (string) $this->KODE_SUMBER_DANA : null,
            'REF_ID_REF_DANA' => $this->REF_ID_REF_DANA,
            'DESKRIPSI_SUMBER_DANA' => $this->DESKRIPSI_SUMBER_DANA,
            'PARENT' => [
                'ID_REF_DANA' => optional($this->parent)->ID_REF_DANA,
                'KODE_SUMBER_DANA' => isset(optional($this->parent)->KODE_SUMBER_DANA) ? (string) optional($this->parent)->KODE_SUMBER_DANA : null,
                'REF_ID_REF_DANA' => optional($this->parent)->REF_ID_REF_DANA,
                'DESKRIPSI_SUMBER_DANA' => optional($this->parent)->DESKRIPSI_SUMBER_DANA,
            ],
            'IS_USED' => (bool) ($this->has_usage ?? false),
            'HAS_CHILDREN' => (bool) ($this->has_children ?? false),
            'CHILDREN' => SumberDanaTreeResource::collection($this->whenLoaded('treeChildren', fn () => $this->treeChildren, collect()))->toArray($request),
        ];
    }
}
