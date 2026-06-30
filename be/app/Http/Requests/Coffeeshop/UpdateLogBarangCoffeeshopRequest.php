<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateLogBarangCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $activeInventarisRule = Rule::exists(
            'inventaris_barang_coffeeshop',
            'ID_INVENTARIS_COFFEESHOP',
        )->where(fn ($query) => $query->where('STATUS_BARANG_COFFEESHOP', '!=', 'Nonaktif'));

        return [
            'ID_INVENTARIS_COFFEESHOP' => ['sometimes', 'required', 'integer', $activeInventarisRule],
            'TGL_CEK_BARANG_COFFEESHOP' => ['sometimes', 'required', 'date'],
            'KONDISI_BARANG_COFFEESHOP' => ['sometimes', 'required', 'string', 'max:25'],
            'KET_BARANG_COFFEESHOP' => ['nullable', 'string', 'max:100'],
        ];
    }
}
