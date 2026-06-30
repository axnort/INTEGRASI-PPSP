<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EvaluasiMandiriResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $statusParts = explode('#', $this->STATUS_EVAL_MANDIRI ?? '');
        $status = $statusParts[0];
        $catatan = $statusParts[1] ?? null;

        return [
            'id_tr_evaluasi_mandiri' => $this->ID_TR_EVALUASI_MANDIRI,
            'nip_karyawan' => $this->NIP_KARYAWAN,
            'tgl_evaluasi_mandiri' => $this->TGL_EVALUASI_MANDIRI,
            'status_eval_mandiri' => $status,
            'nip_validator_evaluasi_mandiri' => $this->NIP_VALIDATOR_EVALUASI_MANDIRI,
            'catatan_validasi' => $catatan,
            'tgl_divalidasi' => null,
            'tgl_ditandatangani' => null,
            'validator' => $this->whenLoaded('validator', function () {
                return [
                    'nip_karyawan' => $this->validator->NIP_KARYAWAN,
                    'nama_karyawan' => $this->validator->NAMA_KARYAWAN,
                ];
            }),
            'detailEvaluasi' => DtEvaluasiMandiriResource::collection($this->whenLoaded('detailEvaluasi')),
        ];
    }
}
