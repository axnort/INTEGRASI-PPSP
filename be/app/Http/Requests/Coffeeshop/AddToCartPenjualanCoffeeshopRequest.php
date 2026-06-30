<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class AddToCartPenjualanCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'session_token' => ['required', 'string'],
            'ID_MENU_COFFEESHOP' => ['required', 'integer', 'exists:menu_coffeeshop,ID_MENU_COFFEESHOP'],
            'JML_ITEM_KERANJANG' => ['required', 'integer', 'min:1'],
        ];
    }

    public function attributes(): array
    {
        return [
            'session_token'       => 'sesi pelanggan',
            'ID_MENU_COFFEESHOP'  => 'menu',
            'JML_ITEM_KERANJANG'  => 'jumlah item',
        ];
    }

    public function messages(): array
    {
        return [
            'session_token.required'      => 'Sesi pelanggan tidak ditemukan. Silakan scan ulang QR.',
            'ID_MENU_COFFEESHOP.required' => 'Menu tidak boleh kosong.',
            'ID_MENU_COFFEESHOP.exists'   => 'Menu yang dipilih tidak tersedia.',
            'JML_ITEM_KERANJANG.required' => 'Jumlah item harus diisi.',
            'JML_ITEM_KERANJANG.min'      => 'Jumlah item minimal 1.',
        ];
    }
}
