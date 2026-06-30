<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class VerifikasiPembayaranSiswaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'STATUS_TAGIHAN_SISWA' => [
                'nullable',
                'string',
            ],
        ];
    }

    public function messages(): array
    {
        return [];
    }
}