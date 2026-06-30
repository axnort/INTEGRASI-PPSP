<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\ResourceCollection;

class PresensiKaryawanCollection extends ResourceCollection
{
    /**
     * Transform the resource collection into an array.
     *
     * @return array<int|string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'data' => $this->collection->map(function ($item) {
                return [
                    'id_presensi_karyawan' => $item->ID_PRESENSI_KARYAWAN,
                    'nip_karyawan' => $item->NIP_KARYAWAN,
                    'waktu_masuk' => $item->WAKTU_MASUK,
                    'waktu_keluar' => $item->WAKTU_KELUAR,
                    'status_presensi_karyawan' => $item->STATUS_PRESENSI_KARYAWAN,
                ];
            }),
        ];
    }
}
