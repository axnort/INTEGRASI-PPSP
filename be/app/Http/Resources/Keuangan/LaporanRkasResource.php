<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LaporanRkasResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_DT_PROGKER' => $this->ID_DT_PROGKER,
            'ID_PROGRAM_KERJA' => $this->ID_PROGRAM_KERJA,
            'PROGRAM_KERJA' => optional($this->programKerja)->PROGRAM_KERJA,
            'TAHUN_ANGGARAN' => optional(optional($this->programKerja)->tahunAnggaran)->DESKRIPSI_TAHUN_ANGGARAN,
            'KODE_COA' => optional(optional($this->programKerja)->coa)->KODE_COA,
            'NAMA_COA' => optional(optional($this->programKerja)->coa)->DESKRIPSI_COA,
            'KEGIATAN' => optional(optional($this->programKerja)->kegiatan)->DESKRIPSI_KEGIATAN,
            'ID_REF_DANA' => $this->ID_REF_DANA,
            'SUMBER_DANA' => optional($this->sumberDana)->DESKRIPSI_SUMBER_DANA,
            'QTY' => (int) $this->QTY,
            'VOLUME' => (int) $this->VOLUME,
            'SATUAN' => $this->SATUAN,
            'HARGA_SATUAN' => (float) $this->HARGA_SATUAN,
            'NOMINAL' => (float) $this->NOMINAL,
        ];
    }
}
