<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class VerifyMstKriteriaKetuntasanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'STATUS_KKTP' => ['required', 'string', 'max:20', 'in:Terverifikasi,Revisi'],
        ];
    }

    public function messages(): array
    {
        return [
            'STATUS_KKTP.required' => 'Status pengajuan wajib diisi.',
            'STATUS_KKTP.in' => 'Status pengajuan tidak valid.',
        ];
    }
}
