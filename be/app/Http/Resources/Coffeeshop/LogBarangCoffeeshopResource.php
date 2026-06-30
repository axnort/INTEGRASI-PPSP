<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LogBarangCoffeeshopResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_log_barang_coffeeshop' => $this->ID_LOG_BARANG_COFFEESHOP,
            'id_inventaris_coffeeshop' => $this->ID_INVENTARIS_COFFEESHOP,
            'tgl_cek_barang_coffeeshop' => $this->TGL_CEK_BARANG_COFFEESHOP,
            'kondisi_barang_coffeeshop' => $this->KONDISI_BARANG_COFFEESHOP,
            'ket_barang_coffeeshop' => $this->KET_BARANG_COFFEESHOP,
            'inventaris_barang' => $this->whenLoaded('inventarisBarang', function () {
                return [
                    'id_inventaris_coffeeshop' => $this->inventarisBarang->ID_INVENTARIS_COFFEESHOP,
                    'nama_barang_coffeeshop' => $this->inventarisBarang->NAMA_BARANG_COFFEESHOP,
                    'status_barang_coffeeshop' => $this->inventarisBarang->STATUS_BARANG_COFFEESHOP,
                ];
            }),
        ];
    }
}
