<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\ResourceCollection;

class BuktiPelatihanCollection extends ResourceCollection
{
    public function toArray(Request $request): array
    {
        return [
            'data' => $this->collection->map(function ($item) {
                $statusParts = explode('#', $item->STATUS_PRESTASI_PELATIHAN);
                $status = $statusParts[0];
                
                return [
                    'id_prestasi_pelatihan' => $item->ID_PRESTASI_PELATIHAN,
                    'nip_karyawan' => $item->NIP_KARYAWAN,
                    'jenis_prestasi_pelatihan' => $item->JENIS_PRESTASI_PELATIHAN,
                    'nama_prestasi_pelatihan' => $item->NAMA_PRETASI_PELATIHAN,
                    'tgl_prestasi_pelatihan' => $item->TGL_PRESTASI_PELATIHAN,
                    'status_prestasi_pelatihan' => $status,
                ];
            }),
        ];
    }
}
