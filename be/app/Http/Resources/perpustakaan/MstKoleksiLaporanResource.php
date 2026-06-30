<?php

namespace App\Http\Resources\perpustakaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MstKoleksiLaporanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_mst_laporan' => $this->ID_MST_LAPORAN,
            'id_pkl_siswa' => $this->ID_PKL_SISWA,
            'is_delete' => $this->IS_DELETE,
            'judul_laporan' => $this->getAttribute('judul_laporan')
                ?? $this->pklSiswa?->JUDUL_LAPORAN_PKL,
            'keterangan_laporan' => $this->getAttribute('keterangan_laporan'),
            'status_buku' => $this->getAttribute('status_buku'),
            'id_cp_koleksi' => $this->getAttribute('id_cp_koleksi'),
            'total_copy_count' => $this->getAttribute('total_copy_count'),
            'available_copy_count' => $this->getAttribute('available_copy_count'),
            'is_available' => $this->getAttribute('is_available'),
            'pkl_siswa' => $this->whenLoaded('pklSiswa', function () {
                return [
                    'id_pkl_siswa' => $this->pklSiswa?->ID_PKL_SISWA,
                    'id_siswa_tetap' => $this->pklSiswa?->ID_SISWA_TETAP,
                    'nip_karyawan' => $this->pklSiswa?->NIP_KARYAWAN,
                    'status_pkl_siswa' => $this->pklSiswa?->STATUS_PKL_SISWA,
                    'nilai_pkl' => $this->pklSiswa?->NILAI_PKL,
                    'judul_laporan_pkl' => $this->pklSiswa?->JUDUL_LAPORAN_PKL,
                    'link_laporan_pkl' => $this->pklSiswa?->LINK_LAPORAN_PKL,
                    'link_gambar_map' => $this->pklSiswa?->LINK_GAMBAR_MAP,
                ];
            }),
            'primary_cp_koleksi' => $this->whenLoaded('primaryCpKoleksi', function () {
                return $this->formatCopy($this->primaryCpKoleksi);
            }),
            'cp_koleksi' => $this->whenLoaded('cpKoleksi', function () {
                return $this->cpKoleksi
                    ->map(fn ($copy) => $this->formatCopy($copy))
                    ->values();
            }),
        ];
    }

    private function formatCopy($copy): ?array
    {
        if (!$copy) {
            return null;
        }

        return [
            'id_cp_koleksi' => $copy->ID_CP_KOLEKSI,
            'isbn' => $copy->ISBN,
            'id_mst_laporan' => $copy->ID_MST_LAPORAN,
            'status_buku' => $copy->STATUS_BUKU,
        ];
    }
}
