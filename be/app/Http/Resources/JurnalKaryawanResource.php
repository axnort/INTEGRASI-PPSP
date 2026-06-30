<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class JurnalKaryawanResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $statusParts = explode('#', $this->STATUS_J_KARYAWAN);
        $status = $statusParts[0];
        $catatan = $statusParts[1] ?? null;

        return [
            'id_tr_jurnal_karyawan' => $this->ID_TR_JURNAL_KARYAWAN ?? $this->id,
            'nip_karyawan' => $this->NIP_KARYAWAN,
            'ketugasan_karyawan' => $this->KETUGASAN_KARYAWAN,
            'minggu_karyawan' => $this->MINGGU_KARYAWAN,
            'tgl_penyerahan_karyawan' => $this->TGL_PENYERAHAN_KARYAWAN,
            'nip_validator_karyawan' => $this->NIP_VALIDATOR_KARYAWAN,
            'status_j_karyawan' => $status,
            'catatan_validasi' => $catatan,
            'karyawan' => $this->whenLoaded('karyawan', function () {
                return new KaryawanResource($this->karyawan);
            }),
            'validator' => $this->whenLoaded('validator', function () {
                return new KaryawanResource($this->validator);
            }),
            'detail_jurnal' => $this->whenLoaded('detailJurnal', function () {
                return DtJurnalKaryawanResource::collection($this->detailJurnal);
            }),
        ];
    }
}
