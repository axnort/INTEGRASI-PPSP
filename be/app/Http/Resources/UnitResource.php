<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UnitResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id_unit' => $this->ID_UNIT,
            'kode_unit' => $this->KODE_UNIT,
            'nama_unit' => $this->NAMA_UNIT,
            'nip_karyawan' => $this->NIP_KARYAWAN,
        ];
    }
}
