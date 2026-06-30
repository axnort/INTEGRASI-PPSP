<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DtJurnalWaliResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id_dt_jurnal_wali' => $this->ID_DT_JURNAL_WALI,
            'id_jurnal_wali' => $this->ID_JURNAL_WALI,
            'dt_tgl_jurnal_wali' => $this->DT_TGL_JURNAL_WALI?->format('Y-m-d'),
            'dt_program_wali' => $this->DT_PROGRAM_WALI,
            'dt_kegiatan_wali' => $this->DT_KEGIATAN_WALI,
            'dt_indikator_wali' => $this->DT_INDIKATOR_WALI,
            'dt_sasaran_wali' => $this->DT_SASARAN_WALI,
            'dt_target_wali' => $this->DT_TARGET_WALI,
            'dt_kendala_wali' => $this->DT_KENDALA_WALI,
            'dt_solusi_wali' => $this->DT_SOLUSI_WALI,
            'dt_saran_wali' => $this->DT_SARAN_WALI,
            'dt_ket_wali' => $this->DT_KET_WALI,
        ];
    }
}
