<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TagihanSiswaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $totalDibayar = (float) (
            $this->total_dibayar
            ?? ($this->relationLoaded('trPembayarans') ? $this->trPembayarans->sum('JUMLAH_BAYAR') : 0)
        );

        $jumlahTagihan = (float) $this->JUMLAH_TAGIHAN_SISWA;
        $sisaTagihan = max($jumlahTagihan - $totalDibayar, 0);

        return [
            'id_tagihan_siswa' => $this->ID_TAGIHAN_SISWA,
            'id_siswa_tetap' => $this->ID_SISWA_TETAP,
            'id_jenis_tagihan' => $this->ID_JENIS_TAGIHAN,
            'bulan_tagihan_siswa' => $this->BULAN_TAGIHAN_SISWA,
            'tahun_tagihan_siswa' => $this->TAHUN_TAGIHAN_SISWA,
            'jumlah_tagihan_siswa' => $jumlahTagihan,
            'status_tagihan_siswa' => $this->STATUS_TAGIHAN_SISWA,
            'duedate_tagihan_siswa' => $this->DUEDATETIME_TAGIHAN_SISWA,
            'total_dibayar' => $totalDibayar,
            'sisa_tagihan' => strtoupper((string) $this->STATUS_TAGIHAN_SISWA) === 'LUNAS' ? 0 : $sisaTagihan,
            'sudah_lunas' => $sisaTagihan <= 0 || strtoupper((string) $this->STATUS_TAGIHAN_SISWA) === 'LUNAS',

            'siswa' => $this->whenLoaded('siswa', function () {
                return [
                    'id_siswa_tetap' => $this->siswa?->ID_SISWA_TETAP,
                    'nisn_siswa' => $this->siswa?->NISN_SISWA,
                    'nama_siswa_tetap' => $this->siswa?->NAMA_SISWA_TETAP,
                    'kode_ta' => $this->siswa?->KODE_TA,
                ];
            }),

            'jenis_tagihan' => $this->whenLoaded('jenisTagihan', function () {
                return [
                    'id_jenis_tagihan' => $this->jenisTagihan?->ID_JENIS_TAGIHAN,
                    'deskripsi_jenis_tagihan' => $this->jenisTagihan?->DESKRIPSI_JENIS_TAGIHAN,
                ];
            }),
        ];
    }
}
