<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RefPmTreeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_REF_PM' => $this->ID_REF_PM,
            'REF_ID_REF_PM' => $this->REF_ID_REF_PM,
            'NAMA_PM' => $this->NAMA_PM,
            'DESKRIPSI_PM' => $this->DESKRIPSI_PM,
            'PARENT' => [
                'ID_REF_PM' => optional($this->parent)->ID_REF_PM,
                'NAMA_PM' => optional($this->parent)->NAMA_PM,
                'DESKRIPSI_PM' => optional($this->parent)->DESKRIPSI_PM,
            ],
            'IS_USED' => (bool) ($this->has_usage ?? false),
            'HAS_CHILDREN' => (bool) ($this->has_children ?? false),
            'CHILDREN' => RefPmTreeResource::collection($this->whenLoaded('treeChildren', fn () => $this->treeChildren, collect()))->toArray($request),
        ];
    }
}
