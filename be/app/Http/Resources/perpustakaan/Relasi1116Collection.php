<?php

namespace App\Http\Resources\perpustakaan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\ResourceCollection;

class Relasi1116Collection extends ResourceCollection
{
    public function toArray(Request $request): array
    {
        return [
            'data' => Relasi1116Resource::collection($this->collection),
        ];
    }
}
