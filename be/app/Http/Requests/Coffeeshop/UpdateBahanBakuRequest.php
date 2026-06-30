<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class UpdateBahanBakuRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'nama_bahan' => ['sometimes', 'required', 'string', 'max:100'],
            'kuantiti_stok_bahan' => ['sometimes', 'required', 'numeric', 'min:0'],
            'harga_beli' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'satuan_bahan_baku' => ['sometimes', 'required', 'string', 'max:50'],
        ];
    }
}
