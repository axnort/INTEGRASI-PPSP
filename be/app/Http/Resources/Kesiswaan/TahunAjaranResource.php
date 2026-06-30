<?php

namespace App\Http\Resources\Kesiswaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TahunAjaranResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'kode_ta' => $this->KODE_TA,
            'ta' => $this->TA,
            'semester' => $this->SEMESTER,
            'is_current' => $this->IS_CURRENT,
        ];
    }
}
