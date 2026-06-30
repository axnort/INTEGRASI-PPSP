<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MstEvaluasiMandiriResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_mst_evaluasi_mandiri' => $this->ID_MST_EVALUASI_MANDIRI,
            'nama_kompetensi_evaluasi' => $this->NAMA_KOMPETENSI_EVALUASI,
            'is_valid_eval' => $this->IS_VALID_EVAL,
            'is_delete' => $this->IS_DELETE,
        ];
    }
}
