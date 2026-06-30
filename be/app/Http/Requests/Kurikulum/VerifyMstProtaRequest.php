<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class VerifyMstProtaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'STATUS_PROTA' => ['required', 'in:Terverifikasi,Revisi'],
        ];
    }

    public function messages(): array
    {
        return [
            'STATUS_PROTA.required' => 'Status pengajuan wajib diisi.',
            'STATUS_PROTA.in' => 'Status pengajuan tidak valid.',
        ];
    }
}
