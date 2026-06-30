<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CoaTreeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_MASTER_COA' => $this->ID_MASTER_COA,
            'MST_ID_MASTER_COA' => $this->MST_ID_MASTER_COA,
            'KODE_COA' => $this->KODE_COA,
            'DESKRIPSI_COA' => $this->DESKRIPSI_COA,
            'IS_DELETE' => (int) ($this->IS_DELETE ?? 0),
            'PARENT' => [
                'ID_MASTER_COA' => optional($this->parent)->ID_MASTER_COA,
                'KODE_COA' => optional($this->parent)->KODE_COA,
                'DESKRIPSI_COA' => optional($this->parent)->DESKRIPSI_COA,
            ],
            'IS_USED' => $this->has_usage ?? $this->resource->hasUsage(),
            'CHILDREN' => CoaTreeResource::collection($this->whenLoaded('treeChildren', fn () => $this->treeChildren, collect()))->toArray($request),
        ];
    }
}
