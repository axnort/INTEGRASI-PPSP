<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StokMenuResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_stok_menu' => $this->ID_STOK_MENU,
            'id_menu_coffeeshop' => $this->ID_MENU_COFFEESHOP,
            'tgl_stok_menu' => $this->TGL_STOK_MENU,
            'jml_stok_menu' => $this->JML_STOK_MENU,
            'menu' => $this->whenLoaded('menu', function () {
                return [
                    'id_menu_coffeeshop' => $this->menu->ID_MENU_COFFEESHOP,
                    'nama_menu_coffeeshop' => $this->menu->NAMA_MENU_COFFEESHOP,
                    'kategori_menu' => $this->menu->KATEGORI_MENU,
                ];
            }),
        ];
    }
}
