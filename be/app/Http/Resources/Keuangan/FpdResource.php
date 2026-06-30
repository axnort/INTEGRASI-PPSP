<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class FpdResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_FPD' => $this->ID_FPD,
            'ID_PROGRAM_KERJA' => $this->ID_PROGRAM_KERJA,
            'TGL_FPD' => optional($this->TGL_FPD)->format('Y-m-d'),
            'NOMINAL_ANGGARAN' => (float) $this->NOMINAL_ANGGARAN,
            'NOMINAL_FPD' => (float) $this->NOMINAL_FPD,
            'NOMINAL_SISA' => (float) $this->NOMINAL_SISA,
            'NIP_VALIDATOR_FPD' => $this->NIP_VALIDATOR_FPD,
            'STATUS' => $this->status,
            'NAMA_PROGRAM_KERJA' => optional($this->programKerja)->PROGRAM_KERJA,
            'PAGU_PROGRAM_KERJA' => (float) optional($this->programKerja)->TOTAL_PROGKER,
            'NAMA_KEGIATAN' => optional(optional($this->programKerja)->kegiatan)->DESKRIPSI_KEGIATAN,
            'KODE_COA' => optional(optional($this->programKerja)->coa)->KODE_COA,
            'DESKRIPSI_COA' => optional(optional($this->programKerja)->coa)->DESKRIPSI_COA,
            'TAHUN_ANGGARAN' => optional(optional($this->programKerja)->tahunAnggaran)->DESKRIPSI_TAHUN_ANGGARAN,
            'NIP_PENANGGUNG_JAWAB' => optional($this->programKerja)->NIP_PENANGGUNG_JAWAB,
            'NAMA_PENANGGUNG_JAWAB' => optional(optional($this->programKerja)->penanggungJawab)->NAMA_LENGKAP_GELAR
                ?: optional(optional($this->programKerja)->penanggungJawab)->NAMA_KARYAWAN,
            'NAMA_VALIDATOR' => optional($this->validator)->NAMA_LENGKAP_GELAR
                ?: optional($this->validator)->NAMA_KARYAWAN,
            'JABATAN_VALIDATOR' => optional(optional(optional($this->validator)->currentJabatan)->jabatan)->DESKRIPSI_JABATAN,
            'detail' => $this->whenLoaded('detailFpds', function () {
                return $this->detailFpds->map(function ($item) {
                    return [
                        'ID_DT_FPD' => $item->ID_DT_FPD,
                        'ID_DT_PROGKER' => $item->ID_DT_PROGKER,
                        'QTY' => $item->QTY,
                        'VOLUME' => $item->VOLUME,
                        'HARGA_SATUAN' => (float) $item->HARGA_SATUAN,
                        'SATUAN' => $item->SATUAN,
                        'TOTAL' => (float) $item->TOTAL,
                        'LINK_BUKTI_NOTA_FPD' => $item->LINK_BUKTI_NOTA_FPD,
                        'NAMA_RKA' => optional(optional($item->detailProgramKerja)->programKerja)->PROGRAM_KERJA,
                    ];
                });
            }),
        ];
    }
}