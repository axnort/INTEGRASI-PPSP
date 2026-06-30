<?php

namespace App\Http\Resources\Keuangan;

// Saskia - BKU resource start - 30/03/26

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BkuResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_TR_PENERIMAAN'        => $this->ID_TR_PENERIMAAN,
            'ID_REF_PENERIMAAN'       => $this->ID_REF_PENERIMAAN,
            'ID_REF_DANA'             => $this->ID_REF_DANA,
            'DESKRIPSI_TR_PENERIMAAN' => $this->DESKRIPSI_TR_PENERIMAAN,
            'TANGGAL_TR_PENERIMAAN'   => $this->TANGGAL_TR_PENERIMAAN,
            'JUMLAH_TR_PENERIMAAN'    => (double) $this->JUMLAH_TR_PENERIMAAN,
            'NIP_PENERIMA'            => $this->NIP_PENERIMA,
            'SALDO'                   => isset($this->SALDO) ? (double) $this->SALDO : null,

            'KATEGORI_PENERIMAAN'     => optional($this->refPenerimaan)->DESKRIPSI_REF_PENERIMAAN,
            'ID_REF_DANA'             => $this->ID_REF_DANA,
            'NAMA_PENERIMA'           => optional($this->penerima)->NAMA_KARYAWAN,
        ];
    }
}
