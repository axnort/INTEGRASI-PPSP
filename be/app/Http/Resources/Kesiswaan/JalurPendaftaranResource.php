<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class JalurPendaftaranResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_jalur_pendaftaran' => $this->ID_JALUR_PENDAFTARAN,
            'kode_ta' => $this->KODE_TA,
            'tahun_ajaran' => $this->whenLoaded('tahunAjaran', fn () => [
                'kode_ta' => $this->tahunAjaran?->KODE_TA,
                'ta' => $this->tahunAjaran?->TA,
                'semester' => $this->tahunAjaran?->SEMESTER,
                'is_current' => $this->tahunAjaran?->IS_CURRENT,
            ]),
            'nama_jalur' => $this->NAMA_JALUR,
            'tgl_mulai_jalur' => $this->TGL_MULAI_JALUR?->format('Y-m-d'),
            'tgl_selesai_jalur' => $this->TGL_SELESAI_JALUR?->format('Y-m-d'),
            'keterangan_jalur' => $this->KETERANGAN_JALUR,
        ];
    }
}
