<?php

namespace App\Http\Resources\perpustakaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TrPeminjamanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_peminjaman' => $this->ID_PEMINJAMAN,
            'id_siswa_tetap' => $this->ID_SISWA_TETAP,
            'id_cp_koleksi' => $this->ID_CP_KOLEKSI,
            'nip_karyawan' => $this->NIP_KARYAWAN,
            'tgl_pinjam' => $this->TGL_PINJAM,
            'tgl_harus_kembali' => $this->TGL_HARUS_KEMBALI,
            'tgl_kembali' => $this->TGL_KEMBALI,
            'status_peminjaman' => $this->STATUS_PEMINJAMAN,
            'kondisi_buku' => $this->KONDISI_BUKU,
            'keterangan_peminjaman' => $this->KETERANGAN_PEMINJAMAN,
            'denda_peminjaman' => $this->DENDA_PEMINJAMAN,
            'terlambat' => $this->isLate(),
            'jumlah_hari_terlambat' => $this->lateDays(),
            'siswa' => $this->whenLoaded('mstSiswa', function () {
                return [
                    'id_siswa_tetap' => $this->mstSiswa?->ID_SISWA_TETAP,
                    'nisn_siswa' => $this->mstSiswa?->NISN_SISWA,
                    'nama_siswa_tetap' => $this->mstSiswa?->NAMA_SISWA_TETAP,
                    'no_hp_siswa' => $this->mstSiswa?->NO_HP_SISWA,
                ];
            }),
            'karyawan' => $this->whenLoaded('karyawan', function () {
                return [
                    'nip_karyawan' => $this->karyawan?->NIP_KARYAWAN,
                    'nama_karyawan' => $this->karyawan?->NAMA_KARYAWAN,
                ];
            }),
            'cp_koleksi' => $this->whenLoaded('cpKoleksi', function () {
                $copy = $this->cpKoleksi;

                return [
                    'id_cp_koleksi' => $copy?->ID_CP_KOLEKSI,
                    'isbn' => $copy?->ISBN,
                    'id_mst_laporan' => $copy?->ID_MST_LAPORAN,
                    'status_buku' => $copy?->STATUS_BUKU,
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

    private function isLate(): bool
    {
        if (!$this->TGL_HARUS_KEMBALI) {
            return false;
        }

        $comparisonDate = $this->TGL_KEMBALI ?? now();

        return $comparisonDate->gt($this->TGL_HARUS_KEMBALI);
    }

    private function lateDays(): int
    {
        if (!$this->isLate()) {
            return 0;
        }

        $comparisonDate = $this->TGL_KEMBALI ?? now();

        return (int) $this->TGL_HARUS_KEMBALI->diffInDays($comparisonDate);
    }
}
