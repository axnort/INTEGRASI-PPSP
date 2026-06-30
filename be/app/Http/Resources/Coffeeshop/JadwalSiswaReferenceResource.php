<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class JadwalSiswaReferenceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $siswaKelas = $this->siswaKelas;
        $kelas = $siswaKelas?->kelas;

        return [
            'id_siswa_tetap' => $this->ID_SISWA_TETAP,
            'nama_siswa_tetap' => $this->NAMA_SISWA_TETAP,
            'nisn_siswa' => $this->NISN_SISWA,
            'id_siswa_kelas' => $siswaKelas?->ID_SISWA_KELAS,
            'id_kelas' => $kelas?->ID_KELAS,
            'kode_kelas' => $kelas?->KODE_KELAS,
            'nama_tingkatan' => $kelas?->tingkat?->NAMA_TINGKATAN,
            'jurusan_siswa_tetap' => $this->programKeahlian?->NAMA_PROG_KEAHLIAN ?? $kelas?->jurusan_label,
            'nama_kelas_lengkap' => $siswaKelas?->nama_kelas_lengkap,
            'kelas' => $kelas === null ? null : [
                'id_kelas' => $kelas->ID_KELAS,
                'kode_kelas' => $kelas->KODE_KELAS,
                'nama_tingkatan' => $kelas->tingkat?->NAMA_TINGKATAN,
                'jurusan_label' => $this->programKeahlian?->NAMA_PROG_KEAHLIAN ?? $kelas->jurusan_label,
                'nama_kelas_lengkap' => $siswaKelas?->nama_kelas_lengkap,
            ],
        ];
    }
}
