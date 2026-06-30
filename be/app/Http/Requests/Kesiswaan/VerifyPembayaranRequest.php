<?php

namespace App\Http\Requests\Kesiswaan;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class VerifyPembayaranRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'STATUS_VERIF_BAYAR' => ['required', 'string', Rule::in(['TERVERIFIKASI', 'DITOLAK'])],
        ];
    }
}
