<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DtPembelianBahanBakuResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_dt_pembelian_bahan' => $this->ID_DT_PEMBELIAN_BAHAN,
            'id_tr_pembelian_bahan' => $this->ID_TR_PEMBELIAN_BAHAN,
            'id_bahan_baku' => $this->ID_BAHAN_BAKU,
            'jumlah_pembelian' => $this->JUMLAH_PEMBELIAN,
            'satuan_pembelian_bahan_baku' => $this->SATUAN_PEMBELIAN_BAHAN_BAKU,
            'harga_pembelian_bahan' => $this->HARGA_PEMBELIAN_BAHAN,
            'bahan_baku' => $this->whenLoaded('bahanBaku', function () {
                return [
                    'id_bahan_baku' => $this->bahanBaku->ID_BAHAN_BAKU,
                    'nama_bahan' => $this->bahanBaku->NAMA_BAHAN,
                    'kuantiti_stok_bahan' => $this->bahanBaku->KUANTITI_STOK_BAHAN,
                    'harga_beli' => $this->bahanBaku->HARGA_BELI,
                    'satuan_bahan_baku' => $this->bahanBaku->SATUAN_BAHAN_BAKU,
                    'is_delete' => $this->bahanBaku->IS_DELETE,
                ];
            }),
        ];
    }
}
