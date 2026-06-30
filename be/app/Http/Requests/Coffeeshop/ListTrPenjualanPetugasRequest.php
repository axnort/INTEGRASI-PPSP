<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class ListTrPenjualanPetugasRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'string', 'in:all,pending,verified,rejected,pending_dp_confirmation,paid_dp,processing,awaiting_full_payment,pending_full_confirmation,full_payment_confirmed,ready,paid,done,expired'],
            'jenis_penjualan' => ['nullable', 'string', 'max:100'],
        ];
    }
}
