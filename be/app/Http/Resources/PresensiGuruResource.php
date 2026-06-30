<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PresensiGuruResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id_presensi_guru' => $this->id_presensi_guru ?? $this->id,
            'nip_karyawan' => $this->nip_karyawan,
            'id_jurnal_mengajar' => $this->id_jurnal_mengajar,
            'tgl_masuk' => $this->tgl_masuk,
            'jam_masuk' => $this->jam_masuk,
            'jam_keluar' => $this->jam_keluar,
            'status_presensi_guru' => $this->status_presensi_guru,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            'guru' => $this->whenLoaded('guru', function () {
                return new KaryawanResource($this->guru);
            }),
            'jurnalMengajar' => $this->whenLoaded('jurnalMengajar', function () {
                return new JurnalGuruResource($this->jurnalMengajar);
            }),
        ];
    }
}
