<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class JurnalManajemenResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $statusParts = explode('#', $this->STATUS_JURNAL_MANAJEMEN);
        $status = $statusParts[0];
        $catatan = $statusParts[1] ?? null;

        return [
            'id_jurnal_manajemen' => $this->ID_JURNAL_MANAJEMEN,
            'nip_karyawan' => $this->NIP_KARYAWAN,
            'ketugasan_manajemen' => $this->KETUGASAN_MANAJEMEN,
            'minggu_manajemen' => $this->MINGGU_MANAJEMEN,
            'tgl_penyerahan_manajemen' => $this->TGL_PENYERAHAN_MANAJEMEN,
            'nip_validator_manajemen' => $this->NIP_VALIDATOR_MANAJEMEN,
            'status_jurnal_manajemen' => $status,
            'catatan_validasi' => $catatan,
            'penulis' => $this->whenLoaded('penulis', function () {
                return new KaryawanResource($this->penulis);
            }),
            'validator' => $this->whenLoaded('validator', function () {
                return new KaryawanResource($this->validator);
            }),
            'detailJurnal' => $this->whenLoaded('detailJurnal', function () {
                return DtJurnalManajemenResource::collection($this->detailJurnal);
            }),
        ];
    }
}
