<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MenuCoffeeshopResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_menu_coffeeshop' => $this->ID_MENU_COFFEESHOP,
            'nama_menu_coffeeshop' => $this->NAMA_MENU_COFFEESHOP,
            'harga_jual_menu' => $this->HARGA_JUAL_MENU === null ? null : (float) $this->HARGA_JUAL_MENU,
            'harga_pokok_menu' => $this->HARGA_POKOK_MENU === null ? null : (float) $this->HARGA_POKOK_MENU,
            'kategori_menu' => $this->KATEGORI_MENU,
            'link_foto_menu' => $this->LINK_FOTO_MENU,
            'is_delete' => (bool) ($this->IS_DELETE ?? false),
        ];
    }
}
