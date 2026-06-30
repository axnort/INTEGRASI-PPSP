<?php

namespace App\Http\Resources\perpustakaan;

use App\Models\TrPeminjaman;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TrPemusnahanBukuResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $kondisiPemusnahan = $this->resolveKondisiPemusnahan();

        return [
            'id_pemusnahan_buku' => $this->ID_PEMUSNAHAN_BUKU,
            'id_cp_koleksi' => $this->ID_CP_KOLEKSI,
            'ket_pemusnahan_buku' => $this->KET_PEMUSNAHAN_BUKU,
            'tgl_pemusnahan_buku' => $this->TGL_PEMUSNAHAN_BUKU,
            'kondisi_pemusnahan' => $kondisiPemusnahan,
            'is_delete' => $this->IS_DELETE,
            'cp_koleksi' => $this->whenLoaded('cpKoleksi', function () {
                $copy = $this->cpKoleksi;

                return [
                    'id_cp_koleksi' => $copy?->ID_CP_KOLEKSI,
                    'isbn' => $copy?->ISBN,
                    'id_mst_laporan' => $copy?->ID_MST_LAPORAN,
                    'status_buku' => $copy?->STATUS_BUKU,
                    'buku' => $copy?->relationLoaded('mstKoleksiBuku')
                        ? $this->formatBook($copy->mstKoleksiBuku)
                        : null,
                    'laporan' => $copy?->relationLoaded('mstKoleksiLaporan')
                        ? $this->formatReport($copy->mstKoleksiLaporan)
                        : null,
                ];
            }),
        ];
    }

    private function resolveKondisiPemusnahan(): ?string
    {
        $latestCondition = TrPeminjaman::query()
            ->where('ID_CP_KOLEKSI', $this->ID_CP_KOLEKSI)
            ->whereNotNull('TGL_KEMBALI')
            ->orderByDesc('TGL_KEMBALI')
            ->orderByDesc('ID_PEMINJAMAN')
            ->value('KONDISI_BUKU');

        $normalizedLatestCondition = strtolower(trim((string) $latestCondition));

        if ($normalizedLatestCondition === 'rusak') {
            return 'Rusak';
        }

        if ($normalizedLatestCondition === 'hilang') {
            return 'Hilang';
        }

        $normalizedNote = strtolower((string) $this->KET_PEMUSNAHAN_BUKU);

        if (str_contains($normalizedNote, 'rusak')) {
            return 'Rusak';
        }

        if (str_contains($normalizedNote, 'hilang')) {
            return 'Hilang';
        }

        return null;
    }

    private function formatBook($book): ?array
    {
        if (!$book) {
            return null;
        }

        return [
            'isbn' => $book->ISBN,
            'judul_koleksi' => $book->JUDUL_KOLEKSI,
            'pengarang' => $book->PENGARANG,
            'penerbit' => $book->PENERBIT,
            'no_rak_buku' => $book->NO_RAK_BUKU,
            'kategori' => $book->relationLoaded('refKoleksis')
                ? $book->refKoleksis
                    ->map(function ($category) {
                        return [
                            'id_ref_koleksi' => $category->ID_REF_KOLEKSI,
                            'no_kategori_buku' => $category->NO_KATEGORI_BUKU,
                            'deskripsi_kategori' => $category->DESKRIPSI_KATEGORI,
                        ];
                    })
                    ->values()
                : null,
        ];
    }

    private function formatReport($report): ?array
    {
        if (!$report) {
            return null;
        }

        return [
            'id_mst_laporan' => $report->ID_MST_LAPORAN,
            'id_pkl_siswa' => $report->ID_PKL_SISWA,
            'judul_laporan' => $report->pklSiswa?->JUDUL_LAPORAN_PKL,
            'link_laporan' => $report->pklSiswa?->LINK_LAPORAN_PKL,
        ];
    }
}
