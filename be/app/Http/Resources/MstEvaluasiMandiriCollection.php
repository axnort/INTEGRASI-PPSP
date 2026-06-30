<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\ResourceCollection;

class MstEvaluasiMandiriCollection extends ResourceCollection
{
    public function toArray(Request $request): array
    {
        return [
            'data' => $this->collection->map(function ($item) {
                return [
                    'id_mst_evaluasi_mandiri' => $item->ID_MST_EVALUASI_MANDIRI,
                    'nama_kompetensi_evaluasi' => $item->NAMA_KOMPETENSI_EVALUASI,
                    'is_valid_eval' => $item->IS_VALID_EVAL,
                ];
            }),
        ];
    }
}
