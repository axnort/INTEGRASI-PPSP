<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Resources\Json\JsonResource;

class PerencanaanInventarisResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'ID_DT_PROGKER' => $this->ID_DT_PROGKER,
            'ID_PROGRAM_KERJA' => $this->ID_PROGRAM_KERJA,
            'ID_MASTER_COA' => $this->ID_MASTER_COA,
            'KODE_COA' => $this->KODE_COA,
            'NAMA_BARANG' => $this->NAMA_BARANG,
            'KEGIATAN' => $this->KEGIATAN,
            'NAMA_KEGIATAN' => $this->NAMA_KEGIATAN,
            'NOMINAL' => (float) $this->NOMINAL,
            'TGL_AWAL' => $this->TGL_AWAL,
            'TGL_AKHIR' => $this->TGL_AKHIR,
            'QTY' => $this->QTY,
            'HARGA_SATUAN' => $this->HARGA_SATUAN,
            'VOLUME' => $this->VOLUME,
            'SATUAN' => $this->SATUAN,
        ];
    }
}
