<?php

namespace App\Http\Resources\perpustakaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RefKoleksiResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_ref_koleksi' => $this->ID_REF_KOLEKSI,
            'no_kategori_buku' => $this->NO_KATEGORI_BUKU,
            'deskripsi_kategori' => $this->DESKRIPSI_KATEGORI,
            'is_delete' => $this->IS_DELETE,
            'jumlah_koleksi_buku' => $this->whenCounted('mstKoleksiBuku'),
            'koleksi_buku' => $this->whenLoaded('mstKoleksiBuku', function () {
                return $this->mstKoleksiBuku
                    ->map(function ($book) {
                        return [
                            'isbn' => $book->ISBN,
                            'judul_koleksi' => $book->JUDUL_KOLEKSI,
                            'pengarang' => $book->PENGARANG,
                            'penerbit' => $book->PENERBIT,
                            'is_delete' => $book->IS_DELETE,
                        ];
                    })
                    ->values();
            }),
        ];
    }
}
