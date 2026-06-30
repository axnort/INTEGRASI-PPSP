<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UnitResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_UNIT' => $this->ID_UNIT,
            'NIP_KARYAWAN' => $this->NIP_KARYAWAN,
            'KODE_UNIT' => $this->KODE_UNIT,
            'NAMA_UNIT' => $this->NAMA_UNIT,
            'IS_DELETE' => $this->IS_DELETE,
            'KARYAWAN' => $this->whenLoaded('karyawan', function () {
                return [
                    'NIP_KARYAWAN' => $this->karyawan->NIP_KARYAWAN,
                    'NAMA_KARYAWAN' => $this->karyawan->NAMA_KARYAWAN,
                ];
            }),
        ];
    }
}
