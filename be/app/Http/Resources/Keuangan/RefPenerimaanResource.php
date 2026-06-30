<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RefPenerimaanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_ref_penerimaan' => $this->ID_REF_PENERIMAAN,
            'ref_id_ref_penerimaan' => $this->REF_ID_REF_PENERIMAAN,
            'deskripsi_ref_penerimaan' => $this->DESKRIPSI_REF_PENERIMAAN,

            'parent' => $this->whenLoaded('parent', function () {
                return [
                    'id_ref_penerimaan' => $this->parent?->ID_REF_PENERIMAAN,
                    'deskripsi_ref_penerimaan' => $this->parent?->DESKRIPSI_REF_PENERIMAAN,
                ];
            }),

            'children_count' => $this->when(
                $this->relationLoaded('children'),
                fn () => $this->children->count()
            ),

            'transaksi_count' => $this->when(
                $this->relationLoaded('transaksiPenerimaans'),
                fn () => $this->transaksiPenerimaans->count()
            ),
        ];
    }
}
