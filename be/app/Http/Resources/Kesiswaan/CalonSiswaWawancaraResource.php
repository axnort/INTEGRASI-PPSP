<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CalonSiswaWawancaraResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $calon = $this->calonSiswa;
        $jalur = $this->jalurPendaftaran;

        return [
            'id_pendaftaran' => $this->ID_PENDAFTARAN,
            'no_pendaftaran' => $this->NO_PENDAFTARAN,
            'kode_calon' => $calon?->KODE_CALON,
            'nama_calon' => $calon?->NAMA_CALON,
            'email_calon_siswa' => $calon?->EMAIL_CALON_SISWA,
            'nisn_calon' => $calon?->NISN_CALON,
            'nik_calon' => $calon?->NIK_CALON,
            'tempat_lahir_calon' => $calon?->TEMPAT_LAHIR_CALON,
            'tgl_lahir_calon' => $this->dateOnly($calon?->TGL_LAHIR_CALON),
            'gender_calon' => $calon?->GENDER_CALON,
            'agama_calon' => $calon?->AGAMA_CALON,
            'goldar_calon' => $calon?->GOLDAR_CALON,
            'no_hp_calon' => $calon?->NO_HP_CALON,
            'alamat_jalan_calon' => $calon?->ALAMAT_JALAN_CALON,
            'rt_calon' => $calon?->RT_CALON,
            'rw_calon' => $calon?->RW_CALON,
            'kelurahan_calon' => $calon?->KELURAHAN_CALON,
            'kecamatan_calon' => $calon?->KECAMATAN_CALON,
            'kota_kab_calon' => $calon?->KOTA_KAB_CALON,
            'provinsi_calon' => $calon?->PROVINSI_CALON,
            'kode_pos_calon' => $calon?->KODE_POS_CALON,
            'status_tinggal' => $calon?->STATUS_TINGGAL,
            'jarak_rumah' => $calon?->JARAK_RUMAH,
            'jenis_transportasi' => $calon?->JENIS_TRANSPORTASI,
            'nama_ayah' => $calon?->NAMA_AYAH,
            'pekerjaan_ayah' => $calon?->PEKERJAAN_AYAH,
            'penghasilan_ayah' => $calon?->PENGHASILAN_AYAH,
            'nama_ibu' => $calon?->NAMA_IBU,
            'pekerjaan_ibu' => $calon?->PEKERJAAN_IBU,
            'penghasilan_ibu' => $calon?->PENGHASILAN_IBU,
            'nama_wali' => $calon?->NAMA_WALI,
            'pekerjaan_wali' => $calon?->PEKERJAAN_WALI,
            'alamat_wali' => $calon?->ALAMAT_WALI,
            'jumlah_penghasilan_ortu' => $calon?->JUMLAH_PENGHASILAN_ORTU,
            'asal_sekolah' => $calon?->ASAL_SEKOLAH,
            'alamat_asal_sekolah' => $calon?->ALAMAT_ASAL_SEKOLAH,
            'status_asal_sekolah' => $calon?->STATUS_ASAL_SEKOLAH,
            'kode_ta' => $this->KODE_TA,
            'jalur_pendaf' => $this->JALUR_PENDAF,
            'jalur_pendaftaran' => $jalur?->NAMA_JALUR,
            'nama_gelombang' => $jalur?->NAMA_JALUR,
            'tgl_daftar' => $this->dateOnly($this->TGL_DAFTAR),
            'nilai_bhs_indo' => $this->NILAI_BHS_INDO,
            'nilai_bhs_ing' => $this->NILAI_BHS_ING,
            'nilai_mtk' => $this->NILAI_MTK,
            'nilai_ipa' => $this->NILAI_IPA,
            'pilihan_prodi' => $this->PILIHAN_PRODI,
            'ukuran_baju' => $this->UKURAN_BAJU,
            'alasan_prodi' => $this->ALASAN_PRODI,
            'hobi' => $this->HOBI,
            'cita_cita' => $this->CITA_CITA,
            'organisasi_diikuti' => $this->ORGANISASI_DIIKUTI,
            'sumber_info' => $this->SUMBER_INFO,
            'alasan_daftar' => $this->ALASAN_DAFTAR,
            'orang_dihormati' => $this->ORANG_DIHORMATI,
            'bayar_sps' => $this->BAYAR_SPS,
            'status_pendaf' => $this->STATUS_PENDAF,
            'status_verif_bayar' => $this->STATUS_VERIF_BAYAR,
            'prestasi' => $calon?->prestasis?->map(fn ($prestasi) => [
                'id_prestasi_calon' => $prestasi->ID_PRESTASI_CALON,
                'jenis_prestasi' => $prestasi->JENIS_PRESTASI,
                'nama_prestasi' => $prestasi->NAMA_PRESTASI,
            ])->values() ?? [],
        ];
    }

    private function dateOnly($value): ?string
    {
        return $value ? substr((string) $value, 0, 10) : null;
    }
}
