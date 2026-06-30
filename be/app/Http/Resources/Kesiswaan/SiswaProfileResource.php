<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SiswaProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $siswaKelas = $this->whenLoaded('siswaKelas', fn () => $this->siswaKelas
            ->sortByDesc('ID_SISWA_KELAS')
            ->first());

        return [
            'id_siswa' => $this->ID_SISWA_TETAP,
            'id_pendaftaran' => $this->ID_PENDAFTARAN,
            'kode_ta' => $this->KODE_TA,
            'kode_calon_siswa' => $this->KODE_CALON_SISWA,
            'nisn' => $this->NISN_SISWA,
            'nama' => $this->NAMA_SISWA_TETAP,
            'email' => $this->EMAIL_SISWA,
            'tanggal_lahir' => $this->dateOnly($this->TGL_LAHIR_SISWA),
            'tempat_lahir' => $this->TEMPAT_LAHIR_SISWA,
            'gender' => $this->GENDER_SISWA,
            'golongan_darah' => $this->GOLDAR_SISWA,
            'no_hp' => $this->NO_HP_SISWA,
            'nik' => $this->NIK_SISWA,
            'tahun_lulus' => $this->TAHUN_LULUS,
            'alamat' => [
                'jalan' => $this->ALAMAT_JALAN_SISWA,
                'rt' => $this->RT_SISWA,
                'rw' => $this->RW_SISWA,
                'kelurahan' => $this->KELURAHAN_SISWA,
                'kecamatan' => $this->KECAMATAN_SISWA,
                'kota_kabupaten' => $this->KOTA_KAB_SISWA,
                'provinsi' => $this->PROVINSI_SISWA,
                'kode_pos' => $this->KODE_POS_SISWA,
            ],
            'orang_tua' => [
                'nama_ayah' => $this->NAMA_AYAH_SISWA,
                'nama_ibu' => $this->NAMA_IBU_SISWA,
                'nama_wali' => $this->NAMA_WALI_SISWA,
                'pekerjaan_ayah' => $this->PEKERJAAN_AYAH_SISWA,
                'pekerjaan_ibu' => $this->PEKERJAAN_IBU_SISWA,
                'pekerjaan_wali' => $this->PEKERJAAN_WALI_SISWA,
            ],
            'program_keahlian' => $this->whenLoaded('programKeahlian', fn () => [
                'id' => $this->programKeahlian?->ID_PROG_KEAHLIAN,
                'nama' => $this->programKeahlian?->NAMA_PROG_KEAHLIAN,
            ]),
            'kelas_aktif' => $siswaKelas ? [
                'id_siswa_kelas' => $siswaKelas->ID_SISWA_KELAS,
                'id_kelas' => $siswaKelas->ID_KELAS,
                'kode_kelas' => $siswaKelas->kelas?->KODE_KELAS,
                'kode_ta' => $siswaKelas->KODE_TA,
                'tahun_ajaran' => $siswaKelas->tahunAjaran ? [
                    'kode_ta' => $siswaKelas->tahunAjaran->KODE_TA,
                    'tahun_ajaran' => $siswaKelas->tahunAjaran->TA,
                    'semester' => $siswaKelas->tahunAjaran->SEMESTER,
                ] : null,
            ] : null,
            'pendaftaran' => $this->whenLoaded('pendaftaran', fn () => $this->pendaftaran ? [
                'id_pendaftaran' => $this->pendaftaran->ID_PENDAFTARAN,
                'no_pendaftaran' => $this->pendaftaran->NO_PENDAFTARAN,
                'tanggal_daftar' => $this->dateOnly($this->pendaftaran->TGL_DAFTAR),
                'status_pendaftaran' => $this->pendaftaran->STATUS_PENDAF,
                'jalur_pendaftaran' => $this->pendaftaran->jalurPendaftaran?->NAMA_JALUR,
                'calon_siswa' => $this->pendaftaran->calonSiswa ? [
                    'kode_calon' => $this->pendaftaran->calonSiswa->KODE_CALON,
                    'nama_calon' => $this->pendaftaran->calonSiswa->NAMA_CALON,
                    'email_calon_siswa' => $this->pendaftaran->calonSiswa->EMAIL_CALON_SISWA,
                ] : null,
            ] : null),
        ];
    }

    private function dateOnly($date): ?string
    {
        return $date ? substr((string) $date, 0, 10) : null;
    }
}
