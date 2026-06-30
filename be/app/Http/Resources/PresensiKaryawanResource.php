<?php

namespace App\Http\Resources;

use App\Models\JurnalMengajar;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PresensiKaryawanResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        // Get jurnal info based on NIP and tanggal presensi
        $jurnal = JurnalMengajar::where('NIP_KARYAWAN', $this->NIP_KARYAWAN)
            ->whereDate('TGL_PENYERAHAN', $this->WAKTU_MASUK)
            ->first();

        return [
            'id_presensi_karyawan' => $this->ID_PRESENSI_KARYAWAN ?? $this->id,
            'nip_karyawan' => $this->NIP_KARYAWAN,
            'waktu_masuk' => $this->WAKTU_MASUK ? $this->WAKTU_MASUK->format('Y-m-d H:i:s') : null,
            'waktu_keluar' => $this->WAKTU_KELUAR ? $this->WAKTU_KELUAR->format('Y-m-d H:i:s') : null,
            'status_presensi_karyawan' => $this->STATUS_PRESENSI_KARYAWAN ?? 'Menunggu',
            'karyawan' => $this->whenLoaded('karyawan', function () {
                return [
                    'nip_karyawan' => $this->karyawan->NIP_KARYAWAN,
                    'nama_karyawan' => $this->karyawan->NAMA_KARYAWAN,
                    'nama_lengkap_gelar' => $this->karyawan->NAMA_LENGKAP_GELAR,
                ];
            }),
            'jurnal' => $jurnal ? [
                'id_jurnal_mengajar' => $jurnal->ID_JURNAL_MENGAJAR,
                'status_jurnal_mengajar' => explode('#', $jurnal->STATUS_JURNAL_MENGAJAR ?? '')[0],
                'nip_validator_pengajaran' => $jurnal->NIP_VALIDATOR_PENGAJARAN,
                'validator' => $jurnal->NIP_VALIDATOR_PENGAJARAN ? [
                    'nama_lengkap_gelar' => $jurnal->validator?->NAMA_LENGKAP_GELAR ?? '-'
                ] : null,
            ] : null,
        ];
    }
}
