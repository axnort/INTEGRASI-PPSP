<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TrPkgResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $statusParts = explode('#', $this->STATUS_TR_PKG ?? '');
        $status = $statusParts[0];
        $alasan = $statusParts[1] ?? null;

        return [
            'id_tr_pkg' => $this->ID_TR_PKG,
            'nip_karyawan' => $this->NIP_KARYAWAN,
            'tgl_tr_pkg' => $this->TGL_TR_PKG,
            'nip_evaluator_pkg' => $this->NIP_EVALUATOR_PKG,
            'catatan_evaluator' => $this->CATATAN_EVALUATOR,
            'nip_validator_pkg' => $this->NIP_VALIDATOR_PKG,
            'nilai_akhir_pkg' => $this->NILAI_AKHIR_PKG,
            'nilai_akhir_pkg_label' => \App\Models\DtTrPkg::getLabel($this->NILAI_AKHIR_PKG),
            'nilai_akhir_pkg_keterangan' => \App\Models\DtTrPkg::getKeterangan($this->NILAI_AKHIR_PKG),
            'status_tr_pkg' => $status,
            'alasan_penolakan' => $alasan,
            'detail' => DtTrPkgResource::collection($this->whenLoaded('detailPkg')),
        ];
    }
}
