<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class UpdateCartPenjualanCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'session_token' => ['required', 'string'],
            'JML_ITEM_KERANJANG' => ['required', 'integer', 'min:1'],
        ];
    }

    public function attributes(): array
    {
        return [
            'session_token'      => 'sesi pelanggan',
            'JML_ITEM_KERANJANG' => 'jumlah item',
        ];
    }

    public function messages(): array
    {
        return [
            'session_token.required'      => 'Sesi pelanggan tidak ditemukan. Silakan scan ulang QR.',
            'JML_ITEM_KERANJANG.required' => 'Jumlah item harus diisi.',
            'JML_ITEM_KERANJANG.min'      => 'Jumlah item minimal 1.',
        ];
    }
}
