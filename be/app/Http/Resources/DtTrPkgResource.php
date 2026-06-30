<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DtTrPkgResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id_dt_tr_pkg' => $this->ID_DT_TR_PKG,
            'id_tr_pkg' => $this->ID_TR_PKG,
            'id_mst_pkg' => $this->ID_MST_PKG,
            'nilai_kompetensi_pkg' => $this->NILAI_KOMPETENSI_PKG,
            'nilai_kompetensi_pkg_label' => \App\Models\DtTrPkg::getLabel($this->NILAI_KOMPETENSI_PKG),
            'nilai_kompetensi_pkg_keterangan' => \App\Models\DtTrPkg::getKeterangan($this->NILAI_KOMPETENSI_PKG),
            'is_valid_pkg' => $this->IS_VALID_PKG,
            'kompetensi' => $this->whenLoaded('kompetensi', function () {
                return [
                    'id_mst_pkg' => $this->kompetensi->ID_MST_PKG,
                    'nama_kompetensi_pkg' => $this->kompetensi->NAMA_KOMPETENSI_PKG,
                    'jenis_kompetensi_pkg' => $this->kompetensi->JENIS_KOMPETENSI_PKG,
                    'bobot_kompetensi_pkg' => $this->kompetensi->BOBOT_KOMPETENSI_PKG,
                ];
            }),
        ];
    }
}
