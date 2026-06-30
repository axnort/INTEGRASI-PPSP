<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class VerifyPaymentTrPenjualanPetugasRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'METODE_BAYAR' => ['required', 'string', 'in:Tunai,QRIS,Transfer,Kartu Debit,Debit,E-Wallet'],
            'BUKTI_DP' => ['nullable', 'string', 'max:255'],
            'BUKTI_LUNAS' => ['nullable', 'string', 'max:255'],
        ];
    }
}
