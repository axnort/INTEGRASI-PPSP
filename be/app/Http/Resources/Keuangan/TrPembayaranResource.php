<?php

namespace App\Http\Resources\Keuangan;

use App\Services\FileUploadService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TrPembayaranResource extends JsonResource
{
    // Rapikan output pembayaran
    public function toArray(Request $request): array
    {
        $fileUploadService = app(FileUploadService::class);

        return [
            'id_pembayaran' => $this->ID_PEMBAYARAN,
            'id_siswa_tetap' => $this->ID_SISWA_TETAP,
            'kode_ta' => $this->KODE_TA,
            'id_metode_pembayaran' => $this->ID_METODE_PEMBAYARAN,
            'id_tagihan_siswa' => $this->ID_TAGIHAN_SISWA,
            'tgl_bayar' => $this->TGL_BAYAR,
            'jumlah_bayar' => (float) $this->JUMLAH_BAYAR,
            'link_bukti_bayar' => $this->LINK_BUKTI_BAYAR,
            'url_bukti_bayar' => $this->LINK_BUKTI_BAYAR ? $fileUploadService->url($this->LINK_BUKTI_BAYAR) : null,
            'nip_validator_pembayaran' => $this->NIP_VALIDATOR_PEMBAYARAN,

            'siswa' => $this->whenLoaded('siswa', function () {
                return [
                    'id_siswa_tetap' => $this->siswa?->ID_SISWA_TETAP,
                    'nisn_siswa' => $this->siswa?->NISN_SISWA,
                    'nama_siswa_tetap' => $this->siswa?->NAMA_SISWA_TETAP,
                ];
            }),

            'tagihan' => $this->whenLoaded('tagihanSiswa', function () {
                return [
                    'id_tagihan_siswa' => $this->tagihanSiswa?->ID_TAGIHAN_SISWA,
                    'jumlah_tagihan_siswa' => (float) ($this->tagihanSiswa?->JUMLAH_TAGIHAN_SISWA ?? 0),
                    'status_tagihan_siswa' => $this->tagihanSiswa?->STATUS_TAGIHAN_SISWA,
                    'bulan_tagihan_siswa' => $this->tagihanSiswa?->BULAN_TAGIHAN_SISWA,
                    'tahun_tagihan_siswa' => $this->tagihanSiswa?->TAHUN_TAGIHAN_SISWA,
                ];
            }),

            'metode_pembayaran' => $this->whenLoaded('metodePembayaran', function () {
                return [
                    'id_metode_pembayaran' => $this->metodePembayaran?->ID_METODE_PEMBAYARAN,
                    'deskripsi_metode_pembayaran' => $this->metodePembayaran?->DESKRIPSI_METODE_PEMBAYARAN,
                ];
            }),

            'validator' => $this->whenLoaded('validator', function () {
                return [
                    'nip_karyawan' => $this->validator?->NIP_KARYAWAN,
                    'nama_karyawan' => $this->validator?->NAMA_KARYAWAN,
                ];
            }),
        ];
    }
}
