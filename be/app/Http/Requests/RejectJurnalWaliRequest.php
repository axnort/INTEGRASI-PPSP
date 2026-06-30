<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RejectJurnalWaliRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'catatan_validasi' => 'required|string|max:1000',
        ];
    }

    public function messages(): array
    {
        return [
            'catatan_validasi.required' => 'Alasan penolakan wajib diisi',
            'catatan_validasi.max' => 'Alasan penolakan maksimal 1000 karakter',
        ];
    }
}
