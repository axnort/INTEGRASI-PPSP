<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreLogBarangCoffeeshopRequest extends FormRequest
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
            'items' => ['sometimes', 'array', 'min:1'],
            'items.*.ID_INVENTARIS_COFFEESHOP' => ['required_with:items', 'integer', $activeInventarisRule],
            'items.*.TGL_CEK_BARANG_COFFEESHOP' => ['required_with:items', 'date'],
            'items.*.KONDISI_BARANG_COFFEESHOP' => ['required_with:items', 'string', 'max:25'],
            'items.*.KET_BARANG_COFFEESHOP' => ['nullable', 'string', 'max:100'],
            'ID_INVENTARIS_COFFEESHOP' => ['sometimes', 'required', 'integer', $activeInventarisRule],
            'TGL_CEK_BARANG_COFFEESHOP' => ['sometimes', 'required', 'date'],
            'KONDISI_BARANG_COFFEESHOP' => ['sometimes', 'required', 'string', 'max:25'],
            'KET_BARANG_COFFEESHOP' => ['nullable', 'string', 'max:100'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            if (is_array($this->input('items'))) {
                return;
            }

            if (! $this->filled('ID_INVENTARIS_COFFEESHOP')
                || ! $this->filled('TGL_CEK_BARANG_COFFEESHOP')
                || ! $this->filled('KONDISI_BARANG_COFFEESHOP')) {
                $validator->errors()->add(
                    'ID_INVENTARIS_COFFEESHOP',
                    'Isi data log tunggal atau kirim items untuk batch.',
                );
            }
        });
    }
}
