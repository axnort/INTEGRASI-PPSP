<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DtJurnalManajemenResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_dt_jurnal_manajemen' => $this->ID_DT_JURNAL_MANAJEMEN,
            'id_jurnal_manajemen' => $this->ID_JURNAL_MANAJEMEN,
            'dt_tgl_jurnal_manajemen' => $this->DT_TGL_JURNAL_MANAJEMEN ? date('Y-m-d', strtotime($this->DT_TGL_JURNAL_MANAJEMEN)) : null,
            'dt_program_manajemen' => $this->DT_PROGRAM_MANAJEMEN,
            'dt_kegiatan_manajemen' => $this->DT_KEGIATAN_MANAJEMEN,
            'dt_indikator_manajemen' => $this->DT_INDIKATOR_MANAJEMEN,
            'dt_sasaran_manajemen' => $this->DT_SASARAN_MANAJEMEN,
            'dt_target_manajemen' => $this->DT_TARGET_MANAJEMEN,
            'dt_kendala_manajemen' => $this->DT_KENDALA_MANAJEMEN,
            'dt_saran_manajemen' => $this->DT_SARAN_MANAJEMEN,
            'dt_solusi_manajemen' => $this->DT_SOLUSI_MANAJEMEN,
            'dt_ket_manajemen' => $this->DT_KET_MANAJEMEN,
        ];
    }
}
