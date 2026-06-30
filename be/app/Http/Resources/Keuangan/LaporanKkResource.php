<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LaporanKkResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_FPD' => $this->ID_FPD,
            'TGL_FPD' => $this->TGL_FPD,
            'NOMINAL_FPD' => (float) $this->NOMINAL_FPD,
            'NOMINAL_ANGGARAN' => (float) $this->NOMINAL_ANGGARAN,
            'NOMINAL_SISA' => (float) $this->NOMINAL_SISA,
            'ID_PROGRAM_KERJA' => $this->ID_PROGRAM_KERJA,
            'PROGRAM_KERJA' => optional($this->programKerja)->PROGRAM_KERJA,
            'TAHUN_ANGGARAN' => optional(optional($this->programKerja)->tahunAnggaran)->DESKRIPSI_TAHUN_ANGGARAN,
            'NAMA_VALIDATOR' => optional($this->validator)->NAMA_LENGKAP_GELAR
                ?: optional($this->validator)->NAMA_KARYAWAN,
            'NIP_VALIDATOR_FPD' => $this->NIP_VALIDATOR_FPD,
            'STATUS' => $this->status,
        ];
    }
}
