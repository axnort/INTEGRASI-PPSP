<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AccessLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $actorName = $this->USERNAME;
        if (strtolower($this->ROLE) === 'siswa') {
            $actorName = $this->siswa?->NAMA_SISWA_TETAP ?? $this->USERNAME;
        } else {
            $actorName = $this->karyawan?->NAMA_KARYAWAN ?? $this->USERNAME;
        }

        return [
            'ID_ACCESS_LOG' => $this->ID_ACCESS_LOG,
            'START_LOGIN'   => $this->START_LOGIN,
            'END_LOGIN'     => $this->END_LOGIN,
            'USERNAME'      => $this->USERNAME,
            'ACTOR_NAME'    => $actorName,
            'ROLE'          => $this->ROLE,
        ];
    }
}
