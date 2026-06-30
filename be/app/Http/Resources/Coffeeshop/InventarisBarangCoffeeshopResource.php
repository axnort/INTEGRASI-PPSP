<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InventarisBarangCoffeeshopResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_inventaris_coffeeshop' => $this->ID_INVENTARIS_COFFEESHOP,
            'nama_barang_coffeeshop' => $this->NAMA_BARANG_COFFEESHOP,
            'tgl_beli_barang_coffeeshop' => $this->TGL_BELI_BARANG_COFFEESHOP,
            'harga_barang_coffeeshop' => $this->HARGA_BARANG_COFFEESHOP,
            'jml_barang_coffeeshop' => $this->JML_BARANG_COFFEESHOP,
            'status_barang_coffeeshop' => $this->STATUS_BARANG_COFFEESHOP,
            'log_barang' => $this->whenLoaded('logBarang', function () {
                return LogBarangCoffeeshopResource::collection($this->logBarang)->resolve();
            }),
        ];
    }
}
