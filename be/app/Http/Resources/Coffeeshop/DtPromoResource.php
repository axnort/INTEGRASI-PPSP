<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DtPromoResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_dt_promo' => $this->ID_DT_PROMO,
            'id_promo' => $this->ID_PROMO,
            'id_menu_coffeeshop' => $this->ID_MENU_COFFEESHOP,
            'subtotal_promo' => $this->SUBTOTAL_PROMO,
            'promo' => $this->relationLoaded('promo') && $this->promo !== null ? [
                'id_promo' => $this->promo->ID_PROMO,
                'nama_promo' => $this->promo->NAMA_PROMO ?? null,
            ] : null,
            'menu' => $this->relationLoaded('menu') && $this->menu !== null ? [
                'id_menu_coffeeshop' => $this->menu->ID_MENU_COFFEESHOP,
                'nama_menu_coffeeshop' => $this->menu->NAMA_MENU_COFFEESHOP ?? null,
            ] : null,
        ];
    }
}
