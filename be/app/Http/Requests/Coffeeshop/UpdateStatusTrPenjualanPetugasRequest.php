<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Contracts\Validation\Validator;

class UpdateStatusTrPenjualanPetugasRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'STATUS_DETAIL' => ['nullable', 'string', 'in:processing,completed'],
            'STATUS_TR_PENJUALAN' => ['nullable', 'string', 'in:processing,awaiting_full_payment,ready,done'],
            'STATION' => ['nullable', 'string', 'in:kitchen,barista,waiter'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function (Validator $validator): void {
            if (! $this->filled('STATUS_DETAIL') && ! $this->filled('STATUS_TR_PENJUALAN')) {
                $validator->errors()->add(
                    'STATUS_DETAIL',
                    'STATUS_DETAIL atau STATUS_TR_PENJUALAN wajib diisi.',
                );
            }
        });
    }
}
