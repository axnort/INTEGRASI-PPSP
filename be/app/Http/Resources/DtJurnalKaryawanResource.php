<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DtJurnalKaryawanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_dt_jurnal_karyawan' => $this->ID_DT_JURNAL_KARYAWAN,
            'id_tr_jurnal_karyawan' => $this->ID_TR_JURNAL_KARYAWAN,
            'tgl_dt_karyawan' => $this->TGL_DT_KARYAWAN,
            'waktu_mulai_karyawan' => $this->WAKTU_MULAI_KARYAWAN,
            'waktu_selesai_karyawan' => $this->WAKTU_SELESAI_KARYAWAN,
            'kegiatan_karyawan' => $this->KEGIATAN_KARYAWAN,
            'indikator_karyawan' => $this->INDIKATOR_KARYAWAN,
            'status_kegiatan_karyawan' => $this->STATUS_KEGIATAN_KARYAWAN,
            'saran_kegiatan_karyawan' => $this->SARAN_KEGIATAN_KARYAWAN,
            'solusi_kegiatan_karyawan' => $this->SOLUSI_KEGIATAN_KARYAWAN,
            'keterangan_kegiatan_karyawan' => $this->KETERANGAN_KEGIATAN_KARYAWAN,
        ];
    }
}
