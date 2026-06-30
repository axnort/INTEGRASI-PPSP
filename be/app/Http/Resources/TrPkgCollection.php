<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\ResourceCollection;

class TrPkgCollection extends ResourceCollection
{
    /**
     * Transform the resource collection into an array.
     *
     * @return array<int|string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'data' => $this->collection->map(function ($item) {
                $statusParts = explode('#', $item->STATUS_TR_PKG ?? '');
                $status = $statusParts[0];
                $alasan = $statusParts[1] ?? null;

                return [
                    'id_tr_pkg' => $item->ID_TR_PKG,
                    'nip_karyawan' => $item->NIP_KARYAWAN,
                    'tgl_tr_pkg' => $item->TGL_TR_PKG,
                    'nip_evaluator_pkg' => $item->NIP_EVALUATOR_PKG,
                    'nilai_akhir_pkg' => $item->NILAI_AKHIR_PKG,
                    'nilai_akhir_pkg_label' => \App\Models\DtTrPkg::getLabel($item->NILAI_AKHIR_PKG),
                    'nilai_akhir_pkg_keterangan' => \App\Models\DtTrPkg::getKeterangan($item->NILAI_AKHIR_PKG),
                    'status_tr_pkg' => $status,
                    'alasan_penolakan' => $alasan,
                ];
            }),
        ];
    }
}
