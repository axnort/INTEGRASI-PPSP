<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class ConfirmPaymentPenjualanCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'session_token' => ['required', 'string'],
            'METODE_BAYAR' => ['required', 'string', 'in:Tunai,QRIS,Transfer'],
            'BUKTI_DP' => ['nullable', 'url', 'max:255'],
            'BUKTI_LUNAS' => ['nullable', 'url', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'BUKTI_DP.url' => 'Link bukti pembayaran DP harus berupa URL foto yang valid.',
            'BUKTI_LUNAS.url' => 'Link bukti pembayaran lunas harus berupa URL foto yang valid.',
        ];
    }
}
