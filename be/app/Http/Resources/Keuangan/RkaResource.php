<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RkaResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $detailFpdsCount = $this->detail_fpds_count;

        if ($detailFpdsCount === null && $this->resource instanceof \App\Models\Keuangan\DtlProgramKerja && $this->resource->exists) {
            $detailFpdsCount = $this->resource->detailFpds()->count();
        }

        return [
            'ID_DT_PROGKER' => $this->ID_DT_PROGKER,
            'ID_PROGRAM_KERJA' => $this->ID_PROGRAM_KERJA,
            'ID_REF_DANA' => $this->ID_REF_DANA,
            'QTY' => $this->QTY,
            'VOLUME' => $this->VOLUME,
            'HARGA_SATUAN' => (float) $this->HARGA_SATUAN,
            'SATUAN' => $this->SATUAN,
            'NOMINAL' => (float) $this->NOMINAL,
            'TGL_AWAL' => $this->TGL_AWAL,
            'TGL_AKHIR' => $this->TGL_AKHIR,

            // Relasi nested (Custom Info Tambahan)
            'NAMA_KEGIATAN' => optional(optional($this->programKerja)->kegiatan)->DESKRIPSI_KEGIATAN,
            'NAMA_COA' => optional(optional($this->programKerja)->coa)->DESKRIPSI_COA,
            'KODE_COA' => optional(optional($this->programKerja)->coa)->KODE_COA,
            'TAHUN_ANGGARAN' => optional(optional($this->programKerja)->tahunAnggaran)->DESKRIPSI_TAHUN_ANGGARAN,
            'NAMA_PROGRAM_KERJA' => optional($this->programKerja)->PROGRAM_KERJA,
            'PAGU_PROGRAM_KERJA' => (float) optional($this->programKerja)->TOTAL_PROGKER,

            // Status (dari Program Kerja)
            'STATUS' => optional($this->programKerja)->status,

            // Sumber Dana
            'DESKRIPSI_SUMBER_DANA' => optional($this->sumberDana)->DESKRIPSI_SUMBER_DANA,

            // Flag: apakah sudah diverifikasi Kepsek (NIP terisi & jabatannya benar Kepsek)
            'IS_VERIFIED' => (bool) (
                optional($this->programKerja)->NIP_VALIDATOR_PROGKER && 
                (int) optional(optional($this->programKerja->validatorProgramKerja)->currentJabatan)->ID_JABATAN === 1
            ),

            // Flag: apakah sudah dipakai di FPD
            'IS_USED' => (bool) ($detailFpdsCount > 0),
        ];
    }
}
