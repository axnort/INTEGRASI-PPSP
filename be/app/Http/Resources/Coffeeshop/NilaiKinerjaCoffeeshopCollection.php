<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\ResourceCollection;

class NilaiKinerjaCoffeeshopCollection extends ResourceCollection
{
    public function toArray(Request $request): array
    {
        return NilaiKinerjaCoffeeshopResource::collection($this->collection)->resolve();
    }
}
