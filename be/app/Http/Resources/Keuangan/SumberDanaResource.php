<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SumberDanaResource extends JsonResource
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
            'IS_USED' => $this->has_usage ?? $this->resource->hasUsage(),
            'HAS_CHILDREN' => $this->has_children ?? $this->children()->exists(),
            'REFERENSI_PENERIMAAN' => $this->whenLoaded('trPenerimaans', function () {
                return $this->trPenerimaans->map(fn ($tp) => [
                    'ID_TR_PENERIMAAN' => $tp->ID_TR_PENERIMAAN,
                    'DESKRIPSI' => $tp->DESKRIPSI_TR_PENERIMAAN,
                    'TANGGAL' => $tp->TANGGAL_TR_PENERIMAAN,
                    'JUMLAH' => (double) $tp->JUMLAH_TR_PENERIMAAN,
                ]);
            }),
        ];
    }
}
