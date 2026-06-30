<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TrPembelianBahanBakuResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_tr_pembelian_bahan' => $this->ID_TR_PEMBELIAN_BAHAN,
            'id_jadwal_coffeeshop' => $this->ID_JADWAL_COFFEESHOP,
            'tgl_pembelian_bahan' => optional($this->TGL_PEMBELIAN_BAHAN)->format('Y-m-d'),
            'total_pembelian' => $this->TOTAL_PEMBELIAN,
            'link_nota_pembelian' => $this->LINK_NOTA_PEMBELIAN,
            'detail_pembelian_count' => $this->whenCounted('detailPembelian'),
            'jadwal_coffeeshop' => $this->whenLoaded('jadwalCoffeeshop', function () {
                return [
                    'id_jadwal_coffeeshop' => $this->jadwalCoffeeshop->ID_JADWAL_COFFEESHOP,
                    'tanggal_jadwal_coffeeshop' => $this->jadwalCoffeeshop->TANGGAL_JADWAL_COFFEESHOP,
                    'id_role_coffeeshop' => $this->jadwalCoffeeshop->ID_ROLE_COFFEESHOP,
                    'id_siswa_tetap' => $this->jadwalCoffeeshop->ID_SISWA_TETAP,
                    'nip_karyawan' => $this->jadwalCoffeeshop->NIP_KARYAWAN,
                    'status_presensi' => $this->jadwalCoffeeshop->STATUS_PRESENSI,
                ];
            }),
            'detail_pembelian' => $this->whenLoaded('detailPembelian', function () {
                return DtPembelianBahanBakuResource::collection($this->detailPembelian)->resolve();
            }),
        ];
    }
}
