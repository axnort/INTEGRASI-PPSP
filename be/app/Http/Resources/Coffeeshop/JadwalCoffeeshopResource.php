<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class JadwalCoffeeshopResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $siswaKelas = $this->siswaTetap?->siswaKelas;
        $kelas = $siswaKelas?->kelas;

        return [
            'id_jadwal_coffeeshop' => $this->ID_JADWAL_COFFEESHOP,
            'tipe_jadwal' => $this->ID_SISWA_TETAP !== null ? 'siswa' : 'guru_pendamping',
            'tanggal_jadwal_coffeeshop' => optional($this->TANGGAL_JADWAL_COFFEESHOP)->format('Y-m-d'),
            'status_presensi' => $this->STATUS_PRESENSI,
            'id_nilai_kinerja' => $this->ID_NILAI_KINERJA,
            'nip_validator_presensi' => $this->NIP_VALIDATOR_PRESENSI,
            'role_coffeeshop' => $this->roleCoffeeshop === null ? null : [
                'id_role_coffeeshop' => $this->roleCoffeeshop->ID_ROLE_COFFEESHOP,
                'nama_role_coffeeshop' => $this->roleCoffeeshop->NAMA_ROLE_COFFEESHOP,
            ],
            'siswa' => $this->siswaTetap === null ? null : [
                'id_siswa_tetap' => $this->siswaTetap->ID_SISWA_TETAP,
                'nama_siswa_tetap' => $this->siswaTetap->NAMA_SISWA_TETAP,
                'nisn_siswa' => $this->siswaTetap->NISN_SISWA,
                'id_siswa_kelas' => $siswaKelas?->ID_SISWA_KELAS,
                'id_kelas' => $kelas?->ID_KELAS,
                'kode_kelas' => $kelas?->KODE_KELAS,
                'nama_tingkatan' => $kelas?->tingkat?->NAMA_TINGKATAN,
                'jurusan_siswa_tetap' => $this->siswaTetap?->programKeahlian?->NAMA_PROG_KEAHLIAN ?? $kelas?->jurusan_label,
                'nama_kelas_lengkap' => $siswaKelas?->nama_kelas_lengkap,
                'kelas' => $kelas === null ? null : [
                    'id_kelas' => $kelas->ID_KELAS,
                    'kode_kelas' => $kelas->KODE_KELAS,
                    'nama_tingkatan' => $kelas->tingkat?->NAMA_TINGKATAN,
                    'jurusan_label' => $this->siswaTetap?->programKeahlian?->NAMA_PROG_KEAHLIAN ?? $kelas->jurusan_label,
                    'nama_kelas_lengkap' => $siswaKelas?->nama_kelas_lengkap,
                ],
            ],
            'guru_pendamping' => $this->karyawan === null ? null : [
                'nip_karyawan' => $this->karyawan->NIP_KARYAWAN,
                'nama_karyawan' => $this->karyawan->NAMA_KARYAWAN ?? null,
            ],
        ];
    }
}
