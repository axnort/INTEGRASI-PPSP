<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class JadwalGuruReferenceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'nip_karyawan' => $this->NIP_KARYAWAN,
            'nama_karyawan' => $this->NAMA_KARYAWAN,
            'jabatan_fungsional' => $this->JABATAN_FUNGSIONAL,
            'email_karyawan' => $this->EMAIL_KARYAWAN,
        ];
    }
}
