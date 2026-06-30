<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class StoreBahanBakuRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'nama_bahan' => ['required', 'string', 'max:100'],
            'kuantiti_stok_bahan' => ['required', 'numeric', 'min:0'],
            'harga_beli' => ['nullable', 'numeric', 'min:0'],
            'satuan_bahan_baku' => ['required', 'string', 'max:50'],
        ];
    }
}
