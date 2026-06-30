<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ManajemenCalonSiswaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_pendaftaran' => $this->ID_PENDAFTARAN,
            'kode_calon' => $this->KODE_CALON,
            'kode_ta' => $this->KODE_TA,
            'no_pendaftaran' => $this->NO_PENDAFTARAN,
            'tgl_daftar' => $this->dateOnly($this->TGL_DAFTAR),
            'bukti_bayar' => $this->BUKTI_BAYAR,
            'bayar_sps' => $this->BAYAR_SPS,
            'nilai_bhs_indo' => $this->NILAI_BHS_INDO,
            'nilai_bhs_ing' => $this->NILAI_BHS_ING,
            'nilai_mtk' => $this->NILAI_MTK,
            'nilai_ipa' => $this->NILAI_IPA,
            'ukuran_baju' => $this->UKURAN_BAJU,
            'pilihan_prodi' => $this->PILIHAN_PRODI,
            'sumber_info' => $this->SUMBER_INFO,
            'alasan_daftar' => $this->ALASAN_DAFTAR,
            'alasan_prodi' => $this->ALASAN_PRODI,
            'hobi' => $this->HOBI,
            'cita_cita' => $this->CITA_CITA,
            'orang_dihormati' => $this->ORANG_DIHORMATI,
            'organisasi_diikuti' => $this->ORGANISASI_DIIKUTI,
            'jalur_pendaf' => $this->JALUR_PENDAF,
            'status_pendaf' => $this->STATUS_PENDAF,
            'status_verif_bayar' => $this->STATUS_VERIF_BAYAR,
            'calon_siswa' => $this->whenLoaded('calonSiswa', fn () => $this->calonSiswa ? [
                'kode_calon' => $this->calonSiswa->KODE_CALON,
                'kode_ta' => $this->calonSiswa->KODE_TA,
                'nama_calon' => $this->calonSiswa->NAMA_CALON,
                'email_calon_siswa' => $this->calonSiswa->EMAIL_CALON_SISWA,
                'nisn_calon' => $this->calonSiswa->NISN_CALON,
                'nik_calon' => $this->calonSiswa->NIK_CALON,
                'tgl_lahir_calon' => $this->dateOnly($this->calonSiswa->TGL_LAHIR_CALON),
                'gender_calon' => $this->calonSiswa->GENDER_CALON,
                'tempat_lahir_calon' => $this->calonSiswa->TEMPAT_LAHIR_CALON,
                'no_hp_calon' => $this->calonSiswa->NO_HP_CALON,
                'goldar_calon' => $this->calonSiswa->GOLDAR_CALON,
                'alamat_jalan_calon' => $this->calonSiswa->ALAMAT_JALAN_CALON,
                'rt_calon' => $this->calonSiswa->RT_CALON,
                'rw_calon' => $this->calonSiswa->RW_CALON,
                'kelurahan_calon' => $this->calonSiswa->KELURAHAN_CALON,
                'kecamatan_calon' => $this->calonSiswa->KECAMATAN_CALON,
                'kota_kab_calon' => $this->calonSiswa->KOTA_KAB_CALON,
                'provinsi_calon' => $this->calonSiswa->PROVINSI_CALON,
                'kode_pos_calon' => $this->calonSiswa->KODE_POS_CALON,
                'status_tinggal' => $this->calonSiswa->STATUS_TINGGAL,
                'agama_calon' => $this->calonSiswa->AGAMA_CALON,
                'asal_sekolah' => $this->calonSiswa->ASAL_SEKOLAH,
                'alamat_asal_sekolah' => $this->calonSiswa->ALAMAT_ASAL_SEKOLAH,
                'status_asal_sekolah' => $this->calonSiswa->STATUS_ASAL_SEKOLAH,
                'nama_ayah' => $this->calonSiswa->NAMA_AYAH,
                'nama_ibu' => $this->calonSiswa->NAMA_IBU,
                'nama_wali' => $this->calonSiswa->NAMA_WALI,
                'pekerjaan_ayah' => $this->calonSiswa->PEKERJAAN_AYAH,
                'pekerjaan_ibu' => $this->calonSiswa->PEKERJAAN_IBU,
                'pekerjaan_wali' => $this->calonSiswa->PEKERJAAN_WALI,
                'penghasilan_ayah' => $this->calonSiswa->PENGHASILAN_AYAH,
                'penghasilan_ibu' => $this->calonSiswa->PENGHASILAN_IBU,
                'jumlah_penghasilan_ortu' => $this->calonSiswa->JUMLAH_PENGHASILAN_ORTU,
                'jarak_rumah' => $this->calonSiswa->JARAK_RUMAH,
                'jenis_transportasi' => $this->calonSiswa->JENIS_TRANSPORTASI,
                'alamat_wali' => $this->calonSiswa->ALAMAT_WALI,
                'prestasis' => $this->calonSiswa->relationLoaded('prestasis')
                    ? $this->calonSiswa->prestasis->map(fn ($prestasi) => [
                        'id_prestasi_calon' => $prestasi->ID_PRESTASI_CALON,
                        'kode_calon' => $prestasi->KODE_CALON,
                        'jenis_prestasi' => $prestasi->JENIS_PRESTASI,
                        'nama_prestasi' => $prestasi->NAMA_PRESTASI,
                    ])->values()
                    : [],
            ] : null),
            'dokumen_calon_siswas' => $this->whenLoaded('dokumenCalonSiswas', fn () => $this->dokumenCalonSiswas->map(fn ($dokumen) => [
                'id_dokumen' => $dokumen->ID_DOKUMEN,
                'id_pendaftaran' => $dokumen->ID_PENDAFTARAN,
                'nama_dokumen' => $dokumen->NAMA_DOKUMEN,
                'jenis_dokumen' => $dokumen->JENIS_DOKUMEN,
                'link_dokumen_calon' => $dokumen->LINK_DOKUMEN_CALON,
                'status_verif_dokumen' => $dokumen->STATUS_VERIF_DOKUMEN,
            ])->values()),
            'jalur_pendaftaran' => $this->whenLoaded('jalurPendaftaran', fn () => $this->jalurPendaftaran ? [
                'id_jalur_pendaftaran' => $this->jalurPendaftaran->ID_JALUR_PENDAFTARAN,
                'nama_jalur' => $this->jalurPendaftaran->NAMA_JALUR,
                'tgl_mulai_jalur' => $this->dateOnly($this->jalurPendaftaran->TGL_MULAI_JALUR),
                'tgl_selesai_jalur' => $this->dateOnly($this->jalurPendaftaran->TGL_SELESAI_JALUR),
                'deskripsi_jalur' => $this->jalurPendaftaran->DESKRIPSI_JALUR,
            ] : null),
            'tahun_ajaran' => $this->whenLoaded('tahunAjaran', fn () => $this->tahunAjaran ? [
                'kode_ta' => $this->tahunAjaran->KODE_TA,
                'ta' => $this->tahunAjaran->TA,
                'semester' => $this->tahunAjaran->SEMESTER,
                'is_current' => $this->tahunAjaran->IS_CURRENT,
            ] : null),
            'wawancaras' => $this->whenLoaded('wawancaras', fn () => $this->wawancaras->map(fn ($wawancara) => [
                'id_wawancara' => $wawancara->ID_WAWANCARA,
                'id_pendaftaran' => $wawancara->ID_PENDAFTARAN,
                'nip_karyawan' => $wawancara->NIP_KARYAWAN,
                'tgl_wawancara' => $this->dateOnly($wawancara->TGL_WAWANCARA),
                'waktu_wawancara' => $wawancara->WAKTU_WAWANCARA,
                'tempat_wawancara' => $wawancara->TEMPAT_WAWANCARA,
                'hasil_wawancara' => $wawancara->HASIL_WAWANCARA,
            ])->values()),
        ];
    }

    private function dateOnly($value): ?string
    {
        return $value ? substr((string) $value, 0, 10) : null;
    }
}
