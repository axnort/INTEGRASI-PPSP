<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePromoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'jenis' => $this->input('jenis', 'bundling'),
        ]);
    }

    public function rules(): array
    {
        if ($this->input('jenis') === 'diskon') {
            return [
                'jenis' => ['required', 'in:diskon,bundling'],
                'namaPromo' => ['required', 'string', 'max:100'],
                'persenDiskon' => ['required', 'numeric', 'min:0', 'max:100'],
                'status' => ['nullable', 'string', 'max:100'],
                'tanggalMulai' => ['required', 'date'],
                'tanggalSelesai' => ['required', 'date', 'after_or_equal:tanggalMulai'],
            ];
        }

        return [
            'jenis' => ['required', 'in:diskon,bundling'],
            'namaPromo' => ['required', 'string', 'max:100'],
            'hargaPromo' => ['required', 'numeric', 'min:0'],
            'foto' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', 'string', 'max:100'],
            'tanggalMulai' => ['required', 'date'],
            'tanggalSelesai' => ['required', 'date', 'after_or_equal:tanggalMulai'],
            'menuIds' => ['required', 'array', 'min:1'],
            'menuIds.*' => ['integer', Rule::exists('menu_coffeeshop', 'ID_MENU_COFFEESHOP')],
        ];
    }
}
