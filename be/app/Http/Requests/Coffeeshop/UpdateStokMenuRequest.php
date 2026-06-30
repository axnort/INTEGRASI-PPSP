<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class UpdateStokMenuRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'ID_MENU_COFFEESHOP' => $this->input('ID_MENU_COFFEESHOP', $this->input('id_menu_coffeeshop', $this->input('menu_id'))),
            'TGL_STOK_MENU' => $this->input('TGL_STOK_MENU', $this->input('tgl_stok_menu', $this->input('tanggal'))),
            'JML_STOK_MENU' => $this->input('JML_STOK_MENU', $this->input('jml_stok_menu')),
        ]);
    }

    public function rules(): array
    {
        return [
            'ID_MENU_COFFEESHOP' => ['sometimes', 'required', 'integer', 'exists:menu_coffeeshop,ID_MENU_COFFEESHOP'],
            'TGL_STOK_MENU' => ['sometimes', 'required', 'date'],
            'JML_STOK_MENU' => ['sometimes', 'required', 'integer', 'min:0'],
        ];
    }

    public function messages(): array
    {
        return [
            'ID_MENU_COFFEESHOP.required' => 'Menu wajib dipilih.',
            'ID_MENU_COFFEESHOP.exists' => 'Menu tidak ditemukan.',
            'TGL_STOK_MENU.required' => 'Tanggal stok wajib diisi.',
            'TGL_STOK_MENU.date' => 'Tanggal stok tidak valid.',
            'JML_STOK_MENU.required' => 'Jumlah stok wajib diisi.',
            'JML_STOK_MENU.integer' => 'Jumlah stok harus berupa angka.',
            'JML_STOK_MENU.min' => 'Jumlah stok tidak boleh kurang dari 0.',
        ];
    }
}
