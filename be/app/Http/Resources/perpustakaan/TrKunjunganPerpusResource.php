<?php

namespace App\Http\Resources\perpustakaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TrKunjunganPerpusResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $duration = $this->START_KUNJUNGAN && $this->END_KUNJUNGAN
            ? $this->START_KUNJUNGAN->diffInMinutes($this->END_KUNJUNGAN)
            : null;

        return [
            'id_kunjungan' => $this->ID_KUNJUNGAN,
            'id_siswa_tetap' => $this->ID_SISWA_TETAP,
            'start_kunjungan' => $this->START_KUNJUNGAN,
            'end_kunjungan' => $this->END_KUNJUNGAN,
            'durasi_menit' => $duration,
            'status_kunjungan' => $this->END_KUNJUNGAN ? 'Selesai' : 'Aktif',
            'siswa' => $this->whenLoaded('mstSiswa', function () {
                return [
                    'id_siswa_tetap' => $this->mstSiswa?->ID_SISWA_TETAP,
                    'nisn_siswa' => $this->mstSiswa?->NISN_SISWA,
                    'nama_siswa_tetap' => $this->mstSiswa?->NAMA_SISWA_TETAP,
                    'gender_siswa' => $this->mstSiswa?->GENDER_SISWA,
                    'no_hp_siswa' => $this->mstSiswa?->NO_HP_SISWA,
                ];
            }),
        ];
    }
}
