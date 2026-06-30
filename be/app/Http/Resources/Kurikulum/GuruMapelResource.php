<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GuruMapelResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $mapel = $this->whenLoaded('mapel');
        $programKeahlian = $mapel?->programKeahlian;
        $tingkat = $mapel?->tingkat;
        $tahunAjaran = $mapel?->tahunAjaran;

        return [
            'ID_GURU_MAPEL' => $this->ID_GURU_MAPEL,
            'NIP_KARYAWAN' => $this->NIP_KARYAWAN,
            'KODE_MAPEL' => $this->KODE_MAPEL,
            'karyawan' => $this->whenLoaded('karyawan'),
            'mapel' => $mapel,
            'PROGRAM_KEAHLIAN' => $programKeahlian?->NAMA_PROG_KEAHLIAN ?? $programKeahlian?->NAMA_PROGRAM_KEAHLIAN ?? null,
            'TINGKAT' => $tingkat?->NAMA_TINGKATAN ?? $tingkat?->NAMA_TINGKAT ?? null,
            'SEMESTER_MAPEL' => $tahunAjaran?->SEMESTER ?? $mapel?->SEMESTER_MAPEL ?? null,
            'atp' => $this->whenLoaded('atp'),
        ];
    }
}
