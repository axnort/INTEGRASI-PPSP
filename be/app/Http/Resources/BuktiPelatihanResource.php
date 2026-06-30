<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BuktiPelatihanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $dokumen = $this->relationLoaded('dokumen') ? $this->dokumen : collect();

        $statusParts = explode('#', $this->STATUS_PRESTASI_PELATIHAN);
        $status = $statusParts[0];
        $catatan = $statusParts[1] ?? null;

        return [
            'id' => $this->ID_PRESTASI_PELATIHAN ?? $this->id,
            'nip_karyawan' => $this->NIP_KARYAWAN,
            'jenis_prestasi_pelatihan' => $this->JENIS_PRESTASI_PELATIHAN,
            'nama_prestasi_pelatihan' => $this->NAMA_PRETASI_PELATIHAN,
            'tempat_prestasi_pelatihan' => $this->TEMPAT_PRESTASI_PELATIHAN,
            'tgl_prestasi_pelatihan' => $this->TGL_PRESTASI_PELATIHAN,
            'ket_prestasi_pelatihan' => $this->KET_PRESTASI_PELATIHAN,
            'tgl_lapor' => $this->TGL_LAPOR,
            'status_prestasi_pelatihan' => $status,
            'catatan_validator' => $catatan,
            'link_bukti' => $dokumen->first()?->LINK_DOK_PRESTASI_PELATIHAN,
            'dokumen' => $dokumen->map(function ($item) {
                return [
                    'id' => $item->ID_DOK_PRESTASI_PELATIHAN,
                    'nama_dok_prestasi_pelatihan' => $item->NAMA_DOK_PRESTASI_PELATIHAN,
                    'link_dok_prestasi_pelatihan' => $item->LINK_DOK_PRESTASI_PELATIHAN,
                ];
            })->values(),
        ];
    }
}
