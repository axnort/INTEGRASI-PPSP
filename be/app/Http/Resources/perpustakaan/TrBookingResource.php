<?php

namespace App\Http\Resources\perpustakaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TrBookingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_tr_booking' => $this->ID_TR_BOOKING,
            'id_cp_koleksi' => $this->ID_CP_KOLEKSI,
            'id_siswa_tetap' => $this->ID_SISWA_TETAP,
            'status_booking' => $this->STATUS_BOOKING,
            'tgl_booking' => $this->TGL_BOOKING,
            'waktu_ambil' => $this->WAKTU_AMBIL,
            'siswa' => $this->whenLoaded('mstSiswa', function () {
                return [
                    'id_siswa_tetap' => $this->mstSiswa?->ID_SISWA_TETAP,
                    'nisn_siswa' => $this->mstSiswa?->NISN_SISWA,
                    'nama_siswa_tetap' => $this->mstSiswa?->NAMA_SISWA_TETAP,
                    'no_hp_siswa' => $this->mstSiswa?->NO_HP_SISWA,
                ];
            }),
            'cp_koleksi' => $this->whenLoaded('cpKoleksi', function () {
                $copy = $this->cpKoleksi;

                return [
                    'id_cp_koleksi' => $copy?->ID_CP_KOLEKSI,
                    'isbn' => $copy?->ISBN,
                    'id_mst_laporan' => $copy?->ID_MST_LAPORAN,
                    'status_buku' => $copy?->STATUS_BUKU,
                    'copy_ke' => $copy?->getAttribute('COPY_KE'),
                    'buku' => $copy?->relationLoaded('mstKoleksiBuku')
                        ? [
                            'isbn' => $copy->mstKoleksiBuku?->ISBN,
                            'judul_koleksi' => $copy->mstKoleksiBuku?->JUDUL_KOLEKSI,
                            'pengarang' => $copy->mstKoleksiBuku?->PENGARANG,
                            'link_cover_buku' => $copy->mstKoleksiBuku?->LINK_COVER_BUKU,
                        ]
                        : null,
                    'laporan' => $copy?->relationLoaded('mstKoleksiLaporan')
                        ? [
                            'id_mst_laporan' => $copy->mstKoleksiLaporan?->ID_MST_LAPORAN,
                            'id_pkl_siswa' => $copy->mstKoleksiLaporan?->ID_PKL_SISWA,
                            'judul_laporan' => $copy->mstKoleksiLaporan?->pklSiswa?->JUDUL_LAPORAN_PKL,
                        ]
                        : null,
                ];
            }),
        ];
    }
}
