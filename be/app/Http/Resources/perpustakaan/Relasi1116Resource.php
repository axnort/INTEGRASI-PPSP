<?php

namespace App\Http\Resources\perpustakaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class Relasi1116Resource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_ref_koleksi' => $this->ID_REF_KOLEKSI,
            'isbn' => $this->ISBN,
            'ref_koleksi' => $this->whenLoaded('refKoleksi', function () {
                return [
                    'id_ref_koleksi' => $this->refKoleksi?->ID_REF_KOLEKSI,
                    'no_kategori_buku' => $this->refKoleksi?->NO_KATEGORI_BUKU,
                    'deskripsi_kategori' => $this->refKoleksi?->DESKRIPSI_KATEGORI,
                    'is_delete' => $this->refKoleksi?->IS_DELETE,
                ];
            }),
            'buku' => $this->whenLoaded('mstKoleksiBuku', function () {
                return [
                    'isbn' => $this->mstKoleksiBuku?->ISBN,
                    'judul_koleksi' => $this->mstKoleksiBuku?->JUDUL_KOLEKSI,
                    'pengarang' => $this->mstKoleksiBuku?->PENGARANG,
                    'penerbit' => $this->mstKoleksiBuku?->PENERBIT,
                    'tahun' => $this->mstKoleksiBuku?->TAHUN,
                    'is_delete' => $this->mstKoleksiBuku?->IS_DELETE,
                ];
            }),
        ];
    }
}
