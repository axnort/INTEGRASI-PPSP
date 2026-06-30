<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class ValidateMstKurikulumRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'STATUS_KURIKULUM' => ['nullable', 'in:Terverifikasi,Ditolak'],
        ];
    }

    public function messages(): array
    {
        return [
            'STATUS_KURIKULUM.in' => 'Status kurikulum tidak valid.',
        ];
    }
}
