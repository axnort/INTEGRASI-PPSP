<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RefTaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'KODE_TA' => $this->KODE_TA,
            'TA' => $this->TA,
            'SEMESTER' => $this->SEMESTER,
            'IS_CURRENT' => $this->IS_CURRENT,
        ];
    }
}
