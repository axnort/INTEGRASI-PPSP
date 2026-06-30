<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class JurnalWaliResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $statusParts = explode('#', $this->STATUS_JURNAL_WALI);
        $status = $statusParts[0];
        $catatan = $statusParts[1] ?? null;

        return [
            'id_jurnal_wali' => $this->ID_JURNAL_WALI,
            'nip_karyawan' => $this->NIP_KARYAWAN,
            'tgl_penyerahan_wali' => $this->TGL_PENYERAHAN_WALI,
            'ketugasan_wali' => $this->KETUGASAN_WALI,
            'minggu_wali' => $this->MINGGU_WALI,
            'status_jurnal_wali' => $status,
            'nip_validator_wali' => $this->NIP_VALIDATOR_WALI,
            'catatan_validasi' => $catatan,
            'validator' => $this->whenLoaded('validator', function () {
                return [
                    'nip_karyawan' => $this->validator->NIP_KARYAWAN,
                    'nama_karyawan' => $this->validator->NAMA_KARYAWAN,
                ];
            }),
            'detailJurnal' => DtJurnalWaliResource::collection($this->whenLoaded('detailJurnal')),
        ];
    }
}
