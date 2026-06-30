<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CalonSiswaAuthResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'kode_calon' => $this->KODE_CALON,
            'kode_ta' => $this->KODE_TA,
            'nisn' => $this->NISN_CALON,
            'nama' => $this->NAMA_CALON,
            'email' => $this->EMAIL_CALON_SISWA,
        ];
    }
}
