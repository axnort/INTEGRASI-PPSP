<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RoleCoffeeshopResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_role_coffeeshop' => $this->ID_ROLE_COFFEESHOP,
            'nama_role_coffeeshop' => $this->NAMA_ROLE_COFFEESHOP,
            'jumlah_jadwal' => $this->jadwal_coffeeshop_count,
            'is_protected' => in_array((int) $this->ID_ROLE_COFFEESHOP, [1, 2, 3, 4, 5, 6, 7], true),
        ];
    }
}
