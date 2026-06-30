<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class StoreInventarisBarangCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'NAMA_BARANG_COFFEESHOP' => ['required', 'string', 'max:100'],
            'TGL_BELI_BARANG_COFFEESHOP' => ['required', 'date'],
            'HARGA_BARANG_COFFEESHOP' => ['required', 'numeric', 'min:0'],
            'JML_BARANG_COFFEESHOP' => ['required', 'integer', 'min:1'],
            'STATUS_BARANG_COFFEESHOP' => ['required', 'string', 'max:100'],
        ];
    }
}
