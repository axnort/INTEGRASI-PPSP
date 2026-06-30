<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SiswaPoinResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->ID_PRESTASI_PELANGGARAN_SISWA,
            'kode_ta' => $this->KODE_TA,
            'nama_prestasi' => $this->NAMA_PRESTASI_SISWA,
            'poin_prestasi' => (int) ($this->POIN_PRESTASI_SISWA ?? 0),
            'nama_pelanggaran' => $this->NAMA_PELANGGARAN_SISWA,
            'poin_pelanggaran' => (int) ($this->POIN_PELANGGARAN ?? 0),
            'tahun_ajaran' => $this->whenLoaded('tahunAjaran', fn () => [
                'kode_ta' => $this->tahunAjaran?->KODE_TA,
                'tahun_ajaran' => $this->tahunAjaran?->TA,
                'semester' => $this->tahunAjaran?->SEMESTER,
            ]),
        ];
    }
}
