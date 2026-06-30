<?php

namespace App\Http\Resources\perpustakaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\ResourceCollection;

class RefKoleksiCollection extends ResourceCollection
{
    public function toArray(Request $request): array
    {
        return [
            'data' => RefKoleksiResource::collection($this->collection),
        ];
    }
}
