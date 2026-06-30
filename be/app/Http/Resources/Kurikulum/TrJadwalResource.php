<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TrJadwalResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_TR_JADWAL' => $this->ID_TR_JADWAL,
            'ID_KELAS' => $this->ID_KELAS,
            'NIP_KARYAWAN' => $this->NIP_KARYAWAN,
            'KODE_MAPEL' => $this->KODE_MAPEL,
            'HARI_JADWAL' => $this->HARI_JADWAL,
            'TGL_JADWAL' => $this->TGL_JADWAL,
            'RUANGAN_MAPEL' => $this->RUANGAN_MAPEL,
            'JAM_MULAI_MAPEL' => $this->JAM_MULAI_MAPEL,
            'JAM_SELESAI_MAPEL' => $this->JAM_SELESAI_MAPEL,
            'STATUS_PRESENSI_GURU' => $this->STATUS_PRESENSI_GURU,
            'IS_DELETE' => $this->IS_DELETE,
            'IS_REPEAT' => $this->IS_REPEAT,
            'REPEAT_GROUP' => $this->REPEAT_GROUP,
            'kelas' => $this->whenLoaded('kelas'),
            'mapel' => $this->whenLoaded('mapel'),
            'karyawan' => $this->whenLoaded('karyawan'),
            'presensi' => $this->whenLoaded('presensi'),
        ];
    }
}
