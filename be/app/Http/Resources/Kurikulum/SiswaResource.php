<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SiswaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_SISWA_TETAP' => $this->ID_SISWA_TETAP,
            'ID_PENDAFTARAN' => $this->ID_PENDAFTARAN,
            'KODE_TA' => $this->KODE_TA,
            'KODE_CALON_SISWA' => $this->KODE_CALON_SISWA,
            'NISN_SISWA' => $this->NISN_SISWA,
            'NAMA_SISWA_TETAP' => $this->NAMA_SISWA_TETAP,
            'TGL_LAHIR_SISWA' => $this->dateOnly($this->TGL_LAHIR_SISWA),
            'TEMPAT_LAHIR_SISWA' => $this->TEMPAT_LAHIR_SISWA,
            'GENDER_SISWA' => $this->GENDER_SISWA,
            'GOLDAR_SISWA' => $this->GOLDAR_SISWA,
            'NO_HP_SISWA' => $this->NO_HP_SISWA,
            'EMAIL_SISWA' => $this->EMAIL_SISWA,
            'ALAMAT_JALAN_SISWA' => $this->ALAMAT_JALAN_SISWA,
            'RT_SISWA' => $this->RT_SISWA,
            'RW_SISWA' => $this->RW_SISWA,
            'KELURAHAN_SISWA' => $this->KELURAHAN_SISWA,
            'KECAMATAN_SISWA' => $this->KECAMATAN_SISWA,
            'KOTA_KAB_SISWA' => $this->KOTA_KAB_SISWA,
            'PROVINSI_SISWA' => $this->PROVINSI_SISWA,
            'KODE_POS_SISWA' => $this->KODE_POS_SISWA,
            'NIK_SISWA' => $this->NIK_SISWA,
            'TAHUN_LULUS' => $this->TAHUN_LULUS,
            'NAMA_AYAH_SISWA' => $this->NAMA_AYAH_SISWA,
            'NAMA_IBU_SISWA' => $this->NAMA_IBU_SISWA,
            'NAMA_WALI_SISWA' => $this->NAMA_WALI_SISWA,
            'PEKERJAAN_AYAH_SISWA' => $this->PEKERJAAN_AYAH_SISWA,
            'PEKERJAAN_IBU_SISWA' => $this->PEKERJAAN_IBU_SISWA,
            'PEKERJAAN_WALI_SISWA' => $this->PEKERJAAN_WALI_SISWA,
            'ID_PROG_KEAHLIAN' => $this->ID_PROG_KEAHLIAN,
            'IS_DELETE' => $this->IS_DELETE,
            'jumlah_penempatan' => $this->when(isset($this->jumlah_penempatan), $this->jumlah_penempatan),
            'tahun_ajaran' => $this->whenLoaded('tahunAjaran', fn () => [
                'kode_ta' => $this->tahunAjaran?->KODE_TA,
                'ta' => $this->tahunAjaran?->TA,
                'semester' => $this->tahunAjaran?->SEMESTER,
                'is_current' => $this->tahunAjaran?->IS_CURRENT,
            ]),
            'program_keahlian' => $this->whenLoaded('programKeahlian', fn () => [
                'id_prog_keahlian' => $this->programKeahlian?->ID_PROG_KEAHLIAN,
                'nama_prog_keahlian' => $this->programKeahlian?->NAMA_PROG_KEAHLIAN,
            ]),
        ];
    }

    private function dateOnly($value): ?string
    {
        return $value ? substr((string) $value, 0, 10) : null;
    }
}
