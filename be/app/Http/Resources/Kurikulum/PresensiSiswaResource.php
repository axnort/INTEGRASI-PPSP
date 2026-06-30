<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PresensiSiswaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_PRESENSI_SISWA' => $this->ID_PRESENSI_SISWA,
            'ID_TR_JADWAL' => $this->ID_TR_JADWAL,
            'ID_SISWA_KELAS' => $this->ID_SISWA_KELAS,
            'STATUS_PRESENSI_SISWA' => $this->STATUS_PRESENSI_SISWA,
            'id_presensi_siswa' => $this->ID_PRESENSI_SISWA,
            'id_tr_jadwal' => $this->ID_TR_JADWAL,
            'id_siswa_kelas' => $this->ID_SISWA_KELAS,
            'status_presensi_siswa' => $this->STATUS_PRESENSI_SISWA,
            'siswaKelas' => $this->whenLoaded('siswaKelas'),
            'siswa_kelas' => $this->whenLoaded('siswaKelas'),
            'jadwal' => $this->whenLoaded('jadwal'),
        ];
    }
}
