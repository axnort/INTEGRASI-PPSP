<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class ListInventarisBarangCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string'],
            'status' => ['nullable', 'string'],
            'tgl_beli_dari' => ['nullable', 'date'],
            'tgl_beli_sampai' => ['nullable', 'date', 'after_or_equal:tgl_beli_dari'],
            'sort_by' => ['nullable', 'in:ID_INVENTARIS_COFFEESHOP,NAMA_BARANG_COFFEESHOP,TGL_BELI_BARANG_COFFEESHOP,HARGA_BARANG_COFFEESHOP,JML_BARANG_COFFEESHOP,STATUS_BARANG_COFFEESHOP'],
            'sort_direction' => ['nullable', 'in:asc,desc,ASC,DESC'],
            'paginate' => ['nullable', 'boolean'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }
}
