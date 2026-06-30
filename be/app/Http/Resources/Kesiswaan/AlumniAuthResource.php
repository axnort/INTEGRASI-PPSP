<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AlumniAuthResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_alumni' => $this->ID_SISWA_TETAP,
            'nisn' => $this->NISN_SISWA,
            'nama' => $this->NAMA_SISWA_TETAP,
            'email' => $this->EMAIL_SISWA,
            'tahun_lulus' => $this->TAHUN_LULUS,
            'program_keahlian' => $this->whenLoaded('programKeahlian', fn () => [
                'id' => $this->programKeahlian?->ID_PROG_KEAHLIAN,
                'nama' => $this->programKeahlian?->NAMA_PROG_KEAHLIAN,
            ]),
        ];
    }
}
