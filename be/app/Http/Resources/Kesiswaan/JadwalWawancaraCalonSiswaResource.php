<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class JadwalWawancaraCalonSiswaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_wawancara' => $this->ID_WAWANCARA,
            'id_pendaftaran' => $this->ID_PENDAFTARAN,
            'no_pendaftaran' => $this->pendaftaran?->NO_PENDAFTARAN,
            'nama_jalur' => $this->pendaftaran?->jalurPendaftaran?->NAMA_JALUR,
            'nip_karyawan' => $this->NIP_KARYAWAN,
            'nama_karyawan' => $this->karyawan?->NAMA_KARYAWAN,
            'tgl_wawancara' => $this->TGL_WAWANCARA?->format('Y-m-d'),
            'waktu_wawancara' => $this->WAKTU_WAWANCARA,
            'tempat_wawancara' => $this->TEMPAT_WAWANCARA,
            'status_wawancara_selesai' => filled($this->HASIL_WAWANCARA),
        ];
    }
}
