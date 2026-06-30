<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class ListLogBarangCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string'],
            'inventaris_id' => ['nullable', 'integer', 'exists:inventaris_barang_coffeeshop,ID_INVENTARIS_COFFEESHOP'],
            'tanggal' => ['nullable', 'date'],
            'tanggal_dari' => ['nullable', 'date'],
            'tanggal_sampai' => ['nullable', 'date', 'after_or_equal:tanggal_dari'],
            'status' => ['nullable', 'string'],
            'paginate' => ['nullable', 'boolean'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }
}
