<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\ResourceCollection;

class MenuCoffeeshopCollection extends ResourceCollection
{
    public function toArray(Request $request): array
    {
        return MenuCoffeeshopResource::collection($this->collection)->resolve();
    }
}
