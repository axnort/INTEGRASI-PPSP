<?php

namespace App\Http\Resources\Kesiswaan;

use App\Models\Pendaftaran;
use App\Models\Wawancara;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PendaftaranCalonSiswaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'kode_calon' => $this->KODE_CALON,
            'kode_ta' => $this->KODE_TA,
            'nama_calon' => $this->NAMA_CALON,
            'email_calon_siswa' => $this->EMAIL_CALON_SISWA,
            'nisn_calon' => $this->NISN_CALON,
            'tgl_lahir_calon' => $this->dateOnly($this->TGL_LAHIR_CALON),
            'gender_calon' => $this->GENDER_CALON,
            'tempat_lahir_calon' => $this->TEMPAT_LAHIR_CALON,
            'no_hp_calon' => $this->NO_HP_CALON,
            'goldar_calon' => $this->GOLDAR_CALON,
            'alamat_jalan_calon' => $this->ALAMAT_JALAN_CALON,
            'rt_calon' => $this->RT_CALON,
            'rw_calon' => $this->RW_CALON,
            'kelurahan_calon' => $this->KELURAHAN_CALON,
            'kecamatan_calon' => $this->KECAMATAN_CALON,
            'kota_kab_calon' => $this->KOTA_KAB_CALON,
            'provinsi_calon' => $this->PROVINSI_CALON,
            'kode_pos_calon' => $this->KODE_POS_CALON,
            'status_tinggal' => $this->STATUS_TINGGAL,
            'nik_calon' => $this->NIK_CALON,
            'agama_calon' => $this->AGAMA_CALON,
            'asal_sekolah' => $this->ASAL_SEKOLAH,
            'alamat_asal_sekolah' => $this->ALAMAT_ASAL_SEKOLAH,
            'status_asal_sekolah' => $this->STATUS_ASAL_SEKOLAH,
            'nama_ayah' => $this->NAMA_AYAH,
            'nama_ibu' => $this->NAMA_IBU,
            'nama_wali' => $this->NAMA_WALI,
            'pekerjaan_ayah' => $this->PEKERJAAN_AYAH,
            'pekerjaan_ibu' => $this->PEKERJAAN_IBU,
            'penghasilan_ayah' => $this->PENGHASILAN_AYAH,
            'penghasilan_ibu' => $this->PENGHASILAN_IBU,
            'jumlah_penghasilan_ortu' => $this->JUMLAH_PENGHASILAN_ORTU,
            'jarak_rumah' => $this->JARAK_RUMAH,
            'jenis_transportasi' => $this->JENIS_TRANSPORTASI,
            'alamat_wali' => $this->ALAMAT_WALI,
            'pekerjaan_wali' => $this->PEKERJAAN_WALI,
            'is_delete' => $this->IS_DELETE,
            'tahun_ajaran' => $this->whenLoaded('tahunAjaran', fn () => $this->tahunAjaran ? [
                'kode_ta' => $this->tahunAjaran->KODE_TA,
                'ta' => $this->tahunAjaran->TA,
                'semester' => $this->tahunAjaran->SEMESTER,
                'is_current' => $this->tahunAjaran->IS_CURRENT,
            ] : null),
            'prestasis' => $this->whenLoaded('prestasis', fn () => $this->prestasis->map(fn ($prestasi) => [
                'id_prestasi_calon' => $prestasi->ID_PRESTASI_CALON,
                'kode_calon' => $prestasi->KODE_CALON,
                'jenis_prestasi' => $prestasi->JENIS_PRESTASI,
                'nama_prestasi' => $prestasi->NAMA_PRESTASI,
            ])->values()),
            'pendaftarans' => $this->whenLoaded('pendaftarans', fn () => $this->pendaftarans->map(
                fn (Pendaftaran $pendaftaran) => $this->pendaftaranToArray($pendaftaran)
            )->values()),
        ];
    }

    private function pendaftaranToArray(Pendaftaran $pendaftaran): array
    {
        return [
            'id_pendaftaran' => $pendaftaran->ID_PENDAFTARAN,
            'kode_calon' => $pendaftaran->KODE_CALON,
            'kode_ta' => $pendaftaran->KODE_TA,
            'no_pendaftaran' => $pendaftaran->NO_PENDAFTARAN,
            'tgl_daftar' => $this->dateOnly($pendaftaran->TGL_DAFTAR),
            'bukti_bayar' => $pendaftaran->BUKTI_BAYAR,
            'bayar_sps' => $pendaftaran->BAYAR_SPS,
            'nilai_bhs_indo' => $pendaftaran->NILAI_BHS_INDO,
            'nilai_bhs_ing' => $pendaftaran->NILAI_BHS_ING,
            'nilai_mtk' => $pendaftaran->NILAI_MTK,
            'nilai_ipa' => $pendaftaran->NILAI_IPA,
            'ukuran_baju' => $pendaftaran->UKURAN_BAJU,
            'pilihan_prodi' => $pendaftaran->PILIHAN_PRODI,
            'sumber_info' => $pendaftaran->SUMBER_INFO,
            'alasan_daftar' => $pendaftaran->ALASAN_DAFTAR,
            'alasan_prodi' => $pendaftaran->ALASAN_PRODI,
            'hobi' => $pendaftaran->HOBI,
            'cita_cita' => $pendaftaran->CITA_CITA,
            'orang_dihormati' => $pendaftaran->ORANG_DIHORMATI,
            'organisasi_diikuti' => $pendaftaran->ORGANISASI_DIIKUTI,
            'jalur_pendaf' => $pendaftaran->JALUR_PENDAF,
            'status_pendaf' => $pendaftaran->STATUS_PENDAF,
            'status_verif_bayar' => $pendaftaran->STATUS_VERIF_BAYAR,
            'status_wawancara_selesai' => $pendaftaran->getAttribute('STATUS_WAWANCARA_SELESAI'),
            'status_pengumuman_dipublikasikan' => $pendaftaran->getAttribute('STATUS_PENGUMUMAN_DIPUBLIKASIKAN'),
            'jalur_pendaftaran' => $pendaftaran->relationLoaded('jalurPendaftaran') && $pendaftaran->jalurPendaftaran ? [
                'id_jalur_pendaftaran' => $pendaftaran->jalurPendaftaran->ID_JALUR_PENDAFTARAN,
                'nama_jalur' => $pendaftaran->jalurPendaftaran->NAMA_JALUR,
                'tgl_mulai_jalur' => $this->dateOnly($pendaftaran->jalurPendaftaran->TGL_MULAI_JALUR),
                'tgl_selesai_jalur' => $this->dateOnly($pendaftaran->jalurPendaftaran->TGL_SELESAI_JALUR),
                'deskripsi_jalur' => $pendaftaran->jalurPendaftaran->DESKRIPSI_JALUR,
            ] : null,
            'dokumen_calon_siswas' => $pendaftaran->relationLoaded('dokumenCalonSiswas')
                ? $pendaftaran->dokumenCalonSiswas->map(fn ($dokumen) => [
                    'id_dokumen' => $dokumen->ID_DOKUMEN,
                    'id_pendaftaran' => $dokumen->ID_PENDAFTARAN,
                    'nama_dokumen' => $dokumen->NAMA_DOKUMEN,
                    'jenis_dokumen' => $dokumen->JENIS_DOKUMEN,
                    'link_dokumen_calon' => $dokumen->LINK_DOKUMEN_CALON,
                    'status_verif_dokumen' => $dokumen->STATUS_VERIF_DOKUMEN,
                ])->values()
                : [],
            'wawancaras' => $pendaftaran->relationLoaded('wawancaras')
                ? $pendaftaran->wawancaras->map(fn (Wawancara $wawancara) => [
                    'id_wawancara' => $wawancara->ID_WAWANCARA,
                    'id_pendaftaran' => $wawancara->ID_PENDAFTARAN,
                    'nip_karyawan' => $wawancara->NIP_KARYAWAN,
                    'tgl_wawancara' => $this->dateOnly($wawancara->TGL_WAWANCARA),
                    'waktu_wawancara' => $wawancara->WAKTU_WAWANCARA,
                    'tempat_wawancara' => $wawancara->TEMPAT_WAWANCARA,
                    'hasil_wawancara' => $wawancara->HASIL_WAWANCARA,
                ])->values()
                : [],
        ];
    }

    private function dateOnly($value): ?string
    {
        return $value ? substr((string) $value, 0, 10) : null;
    }
}
