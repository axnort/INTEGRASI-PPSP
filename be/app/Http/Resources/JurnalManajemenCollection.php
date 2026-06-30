<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\ResourceCollection;

class JurnalManajemenCollection extends ResourceCollection
{
    public $collects = JurnalManajemenResource::class;

    public function toArray(Request $request): array
    {
        return parent::toArray($request);
    }
}
