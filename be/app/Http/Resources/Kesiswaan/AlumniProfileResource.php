<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AlumniProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $riwayatKelas = $this->whenLoaded('siswaKelas', fn () => $this->siswaKelas
            ->sortByDesc('ID_SISWA_KELAS')
            ->first());

        return [
            'id_alumni' => $this->ID_SISWA_TETAP,
            'nisn' => $this->NISN_SISWA,
            'nama' => $this->NAMA_SISWA_TETAP,
            'email' => $this->EMAIL_SISWA,
            'tahun_lulus' => $this->TAHUN_LULUS,
            'tanggal_lahir' => $this->dateOnly($this->TGL_LAHIR_SISWA),
            'tempat_lahir' => $this->TEMPAT_LAHIR_SISWA,
            'gender' => $this->GENDER_SISWA,
            'golongan_darah' => $this->GOLDAR_SISWA,
            'no_hp' => $this->NO_HP_SISWA,
            'nik' => $this->NIK_SISWA,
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
            'program_keahlian' => $this->whenLoaded('programKeahlian', fn () => [
                'id' => $this->programKeahlian?->ID_PROG_KEAHLIAN,
                'nama' => $this->programKeahlian?->NAMA_PROG_KEAHLIAN,
            ]),
            'kelas_terakhir' => $riwayatKelas ? [
                'id_kelas' => $riwayatKelas->ID_KELAS,
                'kode_kelas' => $riwayatKelas->kelas?->KODE_KELAS,
                'kode_ta' => $riwayatKelas->KODE_TA,
                'tahun_ajaran' => $riwayatKelas->tahunAjaran?->TA,
                'semester' => $riwayatKelas->tahunAjaran?->SEMESTER,
            ] : null,
        ];
    }

    private function dateOnly($date): ?string
    {
        return $date ? substr((string) $date, 0, 10) : null;
    }
}
