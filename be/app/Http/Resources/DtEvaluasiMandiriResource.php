<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DtEvaluasiMandiriResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id_dt_evaluasi_mandiri' => $this->ID_DT_EVALUASI_MANDIRI,
            'id_mst_evaluasi_mandiri' => $this->ID_MST_EVALUASI_MANDIRI,
            'id_tr_evaluasi_mandiri' => $this->ID_TR_EVALUASI_MANDIRI,
            'nilai_evaluasi_mandiri' => $this->NILAI_EVALUASI_MANDIRI,
            'catatan_khusus_evaluasi' => $this->CATATAN_KHUSUS_EVALUASI,
            'rekomendasi_evaluasi' => $this->REKOMENDASI_EVALUASI,
            'tindaklanjut_evaluasi' => $this->TINDAKLANJUT_EVALUASI,
            'keterangan_evaluasi' => $this->KETERANGAN_EVALUASI,
            'kompetensi' => $this->whenLoaded('kompetensi', function () {
                return [
                    'id_mst_evaluasi_mandiri' => $this->kompetensi->ID_MST_EVALUASI_MANDIRI,
                    'nama_kompetensi' => $this->kompetensi->NAMA_KOMPETENSI_EVALUASI,
                    'deskripsi_kompetensi' => $this->kompetensi->DESKRIPSI_KOMPETENSI ?? null,
                ];
            }),
        ];
    }
}
