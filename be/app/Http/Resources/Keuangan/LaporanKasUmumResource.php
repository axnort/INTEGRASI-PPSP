<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Resources\Json\JsonResource;

class LaporanKasUmumResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'ID_FPD'           => $this->ID_FPD,
            'TGL_FPD'          => $this->TGL_FPD ? $this->TGL_FPD->format('Y-m-d') : null,
            'PROGRAM_KERJA'    => $this->programKerja?->PROGRAM_KERJA ?? '-',
            'NOMINAL_ANGGARAN' => (float) $this->NOMINAL_ANGGARAN,
            'NOMINAL_FPD'      => (float) $this->NOMINAL_FPD,
            'NOMINAL_SISA'     => (float) $this->NOMINAL_SISA,
            'VALIDATOR'        => $this->validator?->NAMA_KARYAWAN ?? '-',
            'JENIS_KAS'        => 'Tunai', // default; dapat dikembangkan berdasar metode
        ];
    }
}
