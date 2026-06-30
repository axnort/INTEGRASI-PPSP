<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class JadwalWawancaraResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_wawancara' => $this->ID_WAWANCARA,
            'id_pendaftaran' => $this->ID_PENDAFTARAN,
            'nip_karyawan' => $this->NIP_KARYAWAN,
            'nama_karyawan' => $this->karyawan?->NAMA_KARYAWAN,
            'tgl_wawancara' => $this->TGL_WAWANCARA?->format('Y-m-d'),
            'waktu_wawancara' => $this->WAKTU_WAWANCARA,
            'tempat_wawancara' => $this->TEMPAT_WAWANCARA,
            'hasil_wawancara' => $this->HASIL_WAWANCARA,
            'no_pendaftaran' => $this->pendaftaran?->NO_PENDAFTARAN,
            'kode_calon' => $this->pendaftaran?->calonSiswa?->KODE_CALON,
            'nama_calon' => $this->pendaftaran?->calonSiswa?->NAMA_CALON,
            'pilihan_prodi' => $this->pendaftaran?->PILIHAN_PRODI,
        ];
    }
}
