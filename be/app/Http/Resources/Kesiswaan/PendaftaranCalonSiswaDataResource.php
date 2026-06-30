<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PendaftaranCalonSiswaDataResource extends JsonResource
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
            'jalur_pendaf' => $this->JALUR_PENDAF,
            'status_pendaf' => $this->STATUS_PENDAF,
            'status_verif_bayar' => $this->STATUS_VERIF_BAYAR,
            'calon_siswa' => $this->whenLoaded('calonSiswa', fn () => $this->calonSiswa ? [
                'kode_calon' => $this->calonSiswa->KODE_CALON,
                'nama_calon' => $this->calonSiswa->NAMA_CALON,
                'email_calon_siswa' => $this->calonSiswa->EMAIL_CALON_SISWA,
                'prestasis' => $this->calonSiswa->relationLoaded('prestasis')
                    ? $this->calonSiswa->prestasis->map(fn ($prestasi) => [
                        'id_prestasi_calon' => $prestasi->ID_PRESTASI_CALON,
                        'jenis_prestasi' => $prestasi->JENIS_PRESTASI,
                        'nama_prestasi' => $prestasi->NAMA_PRESTASI,
                    ])->values()
                    : [],
            ] : null),
            'jalur_pendaftaran' => $this->whenLoaded('jalurPendaftaran', fn () => $this->jalurPendaftaran ? [
                'id_jalur_pendaftaran' => $this->jalurPendaftaran->ID_JALUR_PENDAFTARAN,
                'nama_jalur' => $this->jalurPendaftaran->NAMA_JALUR,
                'tgl_mulai_jalur' => $this->dateOnly($this->jalurPendaftaran->TGL_MULAI_JALUR),
                'tgl_selesai_jalur' => $this->dateOnly($this->jalurPendaftaran->TGL_SELESAI_JALUR),
            ] : null),
            'dokumen_calon_siswas' => $this->whenLoaded('dokumenCalonSiswas', fn () => $this->dokumenCalonSiswas->map(fn ($dokumen) => [
                'id_dokumen' => $dokumen->ID_DOKUMEN,
                'id_pendaftaran' => $dokumen->ID_PENDAFTARAN,
                'nama_dokumen' => $dokumen->NAMA_DOKUMEN,
                'jenis_dokumen' => $dokumen->JENIS_DOKUMEN,
                'link_dokumen_calon' => $dokumen->LINK_DOKUMEN_CALON,
                'status_verif_dokumen' => $dokumen->STATUS_VERIF_DOKUMEN,
            ])->values()),
        ];
    }

    private function dateOnly($value): ?string
    {
        return $value ? substr((string) $value, 0, 10) : null;
    }
}
