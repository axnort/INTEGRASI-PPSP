<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class ListDtResepRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string'],
            'menu_id' => ['nullable', 'integer', 'exists:menu_coffeeshop,ID_MENU_COFFEESHOP'],
            'bahan_baku_id' => ['nullable', 'integer', 'exists:mst_bahan_baku,ID_BAHAN_BAKU'],
            'paginate' => ['nullable', 'boolean'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }
}
