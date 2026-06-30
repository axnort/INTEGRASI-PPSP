<?php

namespace App\Http\Resources\perpustakaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MstKoleksiBukuResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $primaryCategory = $this->relationLoaded('refKoleksis')
            ? $this->refKoleksis->first()
            : null;

        return [
            'isbn' => $this->ISBN,
            'id_ref_koleksi' => $primaryCategory?->ID_REF_KOLEKSI,
            'judul_koleksi' => $this->JUDUL_KOLEKSI,
            'pengarang' => $this->PENGARANG,
            'penerbit' => $this->PENERBIT,
            'tahun' => $this->TAHUN,
            'tgl_masuk_koleksi' => $this->TGL_MASUK_KOLEKSI,
            'jumlah_eksemplar' => $this->JUMLAH_EKSEMPLAR,
            'jumlah_halaman' => $this->JUMLAH_HALAMAN,
            'ukuran_buku' => $this->UKURAN_BUKU,
            'bibliografi' => $this->BIBLIOGRAFI,
            'indeks_awal_akhir' => $this->INDEKS_AWAL_AKHIR,
            'keterangan_buku' => $this->KETERANGAN_BUKU,
            'no_rak_buku' => $this->NO_RAK_BUKU,
            'link_cover_buku' => $this->LINK_COVER_BUKU,
            'is_delete' => $this->IS_DELETE,
            'total_copy_count' => $this->getAttribute('total_copy_count'),
            'available_copy_count' => $this->getAttribute('available_copy_count'),
            'latest_copy_id' => $this->getAttribute('latest_copy_id'),
            'is_available' => $this->getAttribute('is_available'),
            'kategori' => $this->whenLoaded('refKoleksis', function () {
                return $this->refKoleksis
                    ->map(function ($category) {
                        return [
                            'id_ref_koleksi' => $category->ID_REF_KOLEKSI,
                            'no_kategori_buku' => $category->NO_KATEGORI_BUKU,
                            'deskripsi_kategori' => $category->DESKRIPSI_KATEGORI,
                            'is_delete' => $category->IS_DELETE,
                        ];
                    })
                    ->values();
            }),
            'cp_koleksi' => $this->whenLoaded('cpKoleksi', function () {
                return $this->cpKoleksi
                    ->map(function ($copy) {
                        return [
                            'id_cp_koleksi' => $copy->ID_CP_KOLEKSI,
                            'isbn' => $copy->ISBN,
                            'status_buku' => $copy->STATUS_BUKU,
                        ];
                    })
                    ->values();
            }),
        ];
    }
}
