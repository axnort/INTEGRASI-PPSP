<?php

namespace App\Http\Resources\perpustakaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\ResourceCollection;

class TrKunjunganPerpusCollection extends ResourceCollection
{
    public function toArray(Request $request): array
    {
        return [
            'data' => TrKunjunganPerpusResource::collection($this->collection),
        ];
    }
}
