<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LaporanKmResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_TR_PENERIMAAN' => $this->ID_TR_PENERIMAAN,
            'TANGGAL_TR_PENERIMAAN' => $this->TANGGAL_TR_PENERIMAAN,
            'JUMLAH_TR_PENERIMAAN' => (float) $this->JUMLAH_TR_PENERIMAAN,
            'DESKRIPSI_TR_PENERIMAAN' => $this->DESKRIPSI_TR_PENERIMAAN,
            'ID_REF_PENERIMAAN' => $this->ID_REF_PENERIMAAN,
            'KATEGORI_PENERIMAAN' => optional($this->refPenerimaan)->DESKRIPSI_REF_PENERIMAAN,
            'ID_REF_DANA' => $this->ID_REF_DANA,
            'SUMBER_DANA' => optional($this->sumberDana)->DESKRIPSI_SUMBER_DANA,
            'NIP_PENERIMA' => $this->NIP_PENERIMA,
            'NAMA_PENERIMA' => optional($this->penerima)->NAMA_LENGKAP_GELAR
                ?: optional($this->penerima)->NAMA_KARYAWAN,
            'IS_TERVERIFIKASI' => !empty($this->NIP_PENERIMA),
        ];
    }
}
