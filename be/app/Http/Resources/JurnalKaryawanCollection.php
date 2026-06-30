<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\ResourceCollection;

class JurnalKaryawanCollection extends ResourceCollection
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
                    'id_tr_jurnal_karyawan' => $item->ID_TR_JURNAL_KARYAWAN,
                    'nip_karyawan' => $item->NIP_KARYAWAN,
                    'tgl_penyerahan_karyawan' => $item->TGL_PENYERAHAN_KARYAWAN,
                    'status_j_karyawan' => $item->STATUS_J_KARYAWAN,
                ];
            }),
        ];
    }
}
