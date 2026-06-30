<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RefPenerimaanTreeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_ref_penerimaan' => $this->ID_REF_PENERIMAAN,
            'ref_id_ref_penerimaan' => $this->REF_ID_REF_PENERIMAAN,
            'deskripsi_ref_penerimaan' => $this->DESKRIPSI_REF_PENERIMAAN,
            'parent' => [
                'id_ref_penerimaan' => optional($this->parent)->ID_REF_PENERIMAAN,
                'deskripsi_ref_penerimaan' => optional($this->parent)->DESKRIPSI_REF_PENERIMAAN,
            ],
            'children_count' => (int) ($this->children_count ?? 0),
            'transaksi_count' => (int) ($this->transaksi_count ?? 0),
            'children' => RefPenerimaanTreeResource::collection($this->whenLoaded('treeChildren', fn () => $this->treeChildren, collect()))->toArray($request),
        ];
    }
}
