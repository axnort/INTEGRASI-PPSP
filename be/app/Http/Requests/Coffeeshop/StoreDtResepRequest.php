<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class StoreDtResepRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'id_menu_coffeeshop' => ['nullable', 'integer', 'exists:menu_coffeeshop,ID_MENU_COFFEESHOP'],
            'menu' => ['nullable', 'string', 'max:255'],
            'id_bahan_baku' => ['nullable', 'integer', 'exists:mst_bahan_baku,ID_BAHAN_BAKU'],
            'nama_bahan_baku' => ['nullable', 'string', 'max:100'],
            'kuantiti' => ['required', 'numeric', 'gt:0'],
            'satuan' => ['required', 'string', 'max:50'],
        ];
    }
}
