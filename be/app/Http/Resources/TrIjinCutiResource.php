<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TrIjinCutiResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $statusParts = explode('#', $this->status_ijin, 2);
        $status = $statusParts[0];
        $pesanPenolakan = $statusParts[1] ?? null;

        return [
            'id_tr_ic' => $this->ID_TR_IC,
            'nip_karyawan' => $this->NIP_KARYAWAN,
            'karyawan' => new KaryawanResource($this->whenLoaded('karyawan')),
            'tgl_awal' => $this->TGL_AWAL,
            'tgl_selesai' => $this->TGL_SELESAI,
            'keterangan_ijin_cuti' => $this->keterangan_ijin_cuti,
            'status_ijin' => $status,
            'pesan_penolakan' => $pesanPenolakan,
            'jenis_ijin' => $this->jenis_ijin,
            'link_bukti_ijin_cuti' => $this->LINK_BUKTI_IJIN_CUTI,
        ];
    }
}
