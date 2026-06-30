<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MstKelasResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $waliRole = null;
        if ($this->relationLoaded('waliKelas') && $this->waliKelas) {
            $currentJabatan = $this->waliKelas->currentJabatan ?? null;
            if ($currentJabatan) {
                $waliRole = [
                    'id_tr_jabatan' => $currentJabatan->ID_TR_JABATAN ?? null,
                    'id_jabatan' => $currentJabatan->ID_JABATAN ?? null,
                    'deskripsi_jabatan' => $currentJabatan->jabatan?->DESKRIPSI_JABATAN ?? null,
                    'tgl_mulai_jabatan' => $currentJabatan->TGL_MULAI_JABATAN ?? null,
                    'tgl_selesai_jabatan' => $currentJabatan->TGL_SELESAI_JABATAN ?? null,
                    'no_sk_jabatan' => $currentJabatan->NO_SK_JABATAN ?? null,
                ];
            }
        }

        return [
            'ID_KELAS' => $this->ID_KELAS,
            'ID_TINGKAT' => $this->ID_TINGKAT,
            'ID_PROG_KEAHLIAN' => $this->ID_PROG_KEAHLIAN,
            'KODE_KELAS' => $this->KODE_KELAS,
            'KUOTA_KELAS' => $this->KUOTA_KELAS,
            'NIP_KARYAWAN' => $this->NIP_KARYAWAN,
            'IS_DELETE' => $this->IS_DELETE,
            'jumlah_siswa' => $this->when(isset($this->jumlah_siswa), $this->jumlah_siswa),
            'tingkat' => $this->whenLoaded('tingkat'),
            'programKeahlian' => $this->whenLoaded('programKeahlian'),
            'program_keahlian' => $this->whenLoaded('programKeahlian'),
            'waliKelas' => $this->whenLoaded('waliKelas'),
            'wali_kelas' => $this->whenLoaded('waliKelas'),
            'wali_kelas_role' => $waliRole,
        ];
    }
}
