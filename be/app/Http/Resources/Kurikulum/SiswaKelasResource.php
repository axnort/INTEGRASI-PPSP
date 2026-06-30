<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SiswaKelasResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_SISWA_KELAS' => $this->ID_SISWA_KELAS,
            'ID_SISWA_TETAP' => $this->ID_SISWA_TETAP,
            'ID_KELAS' => $this->ID_KELAS,
            'KODE_TA' => $this->KODE_TA,
            'siswa' => $this->whenLoaded('siswa'),
            'kelas' => $this->whenLoaded('kelas'),
            'tahunAjaran' => $this->whenLoaded('tahunAjaran'),
            'tahun_ajaran' => $this->whenLoaded('tahunAjaran'),
        ];
    }
}
