<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\ResourceCollection;

class TrPembelianBahanBakuCollection extends ResourceCollection
{
    public $collects = TrPembelianBahanBakuResource::class;

    public function toArray(Request $request): array
    {
        return [
            'data' => $this->collection,
        ];
    }
}
