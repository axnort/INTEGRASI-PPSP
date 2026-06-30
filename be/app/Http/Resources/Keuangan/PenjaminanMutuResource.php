<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PenjaminanMutuResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_MST_EVALUASI_MANDIRI' => $this->ID_MST_EVALUASI_MANDIRI,
            'NAMA_KOMPETENSI_EVALUASI' => $this->NAMA_KOMPETENSI_EVALUASI,
            'IS_VALID_EVAL' => $this->IS_VALID_EVAL,
            'IS_DELETE' => (int) ($this->IS_DELETE ?? 0),
        ];
    }
}
