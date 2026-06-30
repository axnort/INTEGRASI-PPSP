<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class CashierOrderTrPenjualanPetugasRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'NAMA_PEMBELI' => ['required', 'string', 'max:25'],
            'JENIS_PENJUALAN' => ['nullable', 'string', 'max:100'],
            'METODE_BAYAR' => ['nullable', 'string', 'in:Tunai,QRIS,Transfer,Kartu Debit,Debit,E-Wallet'],
            'LANGSUNG_BAYAR' => ['nullable', 'boolean'],
            'ALAMAT_PEMBELI' => ['nullable', 'string', 'max:100'],
            'DP_PENJUALAN' => ['nullable', 'numeric', 'min:0'],
            'TGL_PEMESANAN' => ['nullable', 'date_format:Y-m-d'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.ID_MENU_COFFEESHOP' => ['required', 'integer', 'distinct', 'exists:menu_coffeeshop,ID_MENU_COFFEESHOP'],
            'items.*.JML_ITEM_PENJUALAN' => ['required', 'integer', 'min:1'],
        ];
    }
}
