<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class VerifyMstProsemRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'STATUS_PROSEM' => ['required', 'in:Terverifikasi,Revisi'],
        ];
    }

    public function messages(): array
    {
        return [
            'STATUS_PROSEM.required' => 'Status pengajuan wajib diisi.',
            'STATUS_PROSEM.in' => 'Status pengajuan tidak valid.',
        ];
    }
}
