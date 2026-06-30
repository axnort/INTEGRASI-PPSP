<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\ResourceCollection;

class AccessLogCollection extends ResourceCollection
{
    public $collects = AccessLogResource::class;

    public function toArray(Request $request): array
    {
        return [
            'data' => $this->collection,
        ];
    }
}
