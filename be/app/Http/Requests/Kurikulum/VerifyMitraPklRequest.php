<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class VerifyMitraPklRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'STATUS_MITRA_PKL' => 'required|in:Aktif,Tidak Relevan',
            'KUOTA_PKL' => 'sometimes|integer|min:0',
        ];
    }
}
