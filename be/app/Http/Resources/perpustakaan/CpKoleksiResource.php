<?php

namespace App\Http\Resources\perpustakaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CpKoleksiResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isReport = empty($this->ISBN) && !empty($this->ID_MST_LAPORAN);
        $activeBooking = $this->relationLoaded('trBooking')
            ? $this->trBooking->first()
            : null;
        $hasActiveLoan = (int) ($this->active_peminjaman_count ?? 0) > 0;
        $normalizedCopyStatus = strtolower(trim((string) $this->STATUS_BUKU));
        $requestStudentId = (int) ($request->query('id_siswa_tetap') ?? 0);
        $bookingBelongsToRequester = $activeBooking
            && $requestStudentId > 0
            && (int) $activeBooking->ID_SISWA_TETAP === $requestStudentId;
        $canBorrow = ! $hasActiveLoan && (
            ($normalizedCopyStatus === 'tersedia' && ! $activeBooking)
            || ($bookingBelongsToRequester && in_array($normalizedCopyStatus, ['dibooking', 'tersedia'], true))
        );
        $borrowStatusLabel = $hasActiveLoan
            ? 'Dipinjam'
            : ($activeBooking ? 'Dibooking' : $this->STATUS_BUKU);

        return [
            'id_cp_koleksi' => $this->ID_CP_KOLEKSI,
            'isbn' => $this->ISBN,
            'id_mst_laporan' => $this->ID_MST_LAPORAN,
            'status_buku' => $this->STATUS_BUKU,
            'jenis_koleksi' => $isReport ? 'laporan' : 'buku',
            'copy_ke' => $this->getAttribute('COPY_KE'),
            'buku' => $this->whenLoaded('mstKoleksiBuku', function () {
                $book = $this->mstKoleksiBuku;

                if (!$book) {
                    return null;
                }

                return [
                    'isbn' => $book->ISBN,
                    'judul_koleksi' => $book->JUDUL_KOLEKSI,
                    'pengarang' => $book->PENGARANG,
                    'penerbit' => $book->PENERBIT,
                    'tahun' => $book->TAHUN,
                    'no_rak_buku' => $book->NO_RAK_BUKU,
                    'link_cover_buku' => $book->LINK_COVER_BUKU,
                    'is_delete' => $book->IS_DELETE,
                ];
            }),
            'laporan' => $this->whenLoaded('mstKoleksiLaporan', function () {
                $report = $this->mstKoleksiLaporan;

                if (!$report) {
                    return null;
                }

                return [
                    'id_mst_laporan' => $report->ID_MST_LAPORAN,
                    'id_pkl_siswa' => $report->ID_PKL_SISWA,
                    'is_delete' => $report->IS_DELETE,
                    'judul_laporan' => $report->pklSiswa?->JUDUL_LAPORAN_PKL,
                    'status_pkl_siswa' => $report->pklSiswa?->STATUS_PKL_SISWA,
                    'link_laporan_pkl' => $report->pklSiswa?->LINK_LAPORAN_PKL,
                ];
            }),
            'jumlah_peminjaman' => $this->whenCounted('trPeminjaman'),
            'jumlah_booking' => $this->whenCounted('trBooking'),
            'jumlah_pemusnahan' => $this->whenCounted('trPemusnahanBuku'),
            'jumlah_peminjaman_aktif' => $this->whenCounted('activePeminjaman'),
            'can_borrow' => $canBorrow,
            'borrow_status_label' => $borrowStatusLabel,
            'active_booking' => $activeBooking ? [
                'id_tr_booking' => $activeBooking->ID_TR_BOOKING,
                'id_siswa_tetap' => $activeBooking->ID_SISWA_TETAP,
                'nisn_siswa' => $activeBooking->mstSiswa?->NISN_SISWA,
                'nama_siswa_tetap' => $activeBooking->mstSiswa?->NAMA_SISWA_TETAP,
                'status_booking' => $activeBooking->STATUS_BOOKING,
            ] : null,
        ];
    }
}
