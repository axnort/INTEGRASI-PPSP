<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DokumenKaryawanResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id_dok_karyawan' => $this->ID_DOK_KARYAWAN,
            'nip_karyawan' => $this->NIP_KARYAWAN,
            'nama_dok_karyawan' => $this->NAMA_DOK_KARYAWAN,
            'status_dok_karyawan' => $this->STATUS_DOK_KARYAWAN,
            'link_dok_karyawan' => $this->LINK_DOK_KARYAWAN,
            'karyawan' => new KaryawanResource($this->whenLoaded('karyawan')),
        ];
    }
}
