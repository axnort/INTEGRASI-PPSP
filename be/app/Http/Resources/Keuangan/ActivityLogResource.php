<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ActivityLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $actorName = $this->ACTOR_USERNAME;
        if (strtolower($this->ACTOR_ROLE) === 'siswa') {
            $actorName = $this->siswa?->NAMA_SISWA_TETAP ?? $this->ACTOR_USERNAME;
        } else {
            $actorName = $this->karyawan?->NAMA_KARYAWAN ?? $this->ACTOR_USERNAME;
        }

        return [
            'ID_ACTIVITY_LOG'      => $this->ID_ACTIVITY_LOG,
            'ID_ACCESS_LOG'        => $this->ID_ACCESS_LOG,
            'EVENT_TIME'           => $this->EVENT_TIME,
            'ACTOR_USERNAME'       => $this->ACTOR_USERNAME,
            'ACTOR_NAME'           => $actorName,
            'ACTOR_ROLE'           => $this->ACTOR_ROLE,
            'ACTIVITY_NAME'        => $this->ACTIVITY_NAME,
            'ACTIVITY_DESCRIPTION' => $this->ACTIVITY_DESCRIPTION,
            'RELATED_DATA'         => $this->RELATED_DATA,
        ];
    }
}
