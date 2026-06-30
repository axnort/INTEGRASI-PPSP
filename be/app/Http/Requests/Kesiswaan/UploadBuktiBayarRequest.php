<?php

namespace App\Http\Requests\Kesiswaan;

use Illuminate\Foundation\Http\FormRequest;

class UploadBuktiBayarRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'BUKTI_BAYAR' => [
                'required',
                'file',
                'mimes:pdf',
                'max:2048',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'BUKTI_BAYAR.required' => 'Bukti pembayaran wajib diunggah.',
            'BUKTI_BAYAR.file' => 'Bukti pembayaran harus berupa file yang valid.',
            'BUKTI_BAYAR.mimes' => 'Bukti pembayaran harus dalam format PDF.',
            'BUKTI_BAYAR.max' => 'Ukuran file bukti pembayaran tidak boleh lebih dari 2 MB.',
        ];
    }

    public function attributes(): array
    {
        return [
            'BUKTI_BAYAR' => 'bukti pembayaran',
        ];
    }
}
