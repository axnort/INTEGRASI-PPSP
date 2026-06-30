<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ValidateJurnalKaryawanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'catatan_validasi' => 'nullable|string|max:1000',
        ];
    }

    public function messages(): array
    {
        return [
            'catatan_validasi.string' => 'Catatan validasi harus berupa teks',
            'catatan_validasi.max' => 'Catatan validasi tidak boleh lebih dari 1000 karakter',
        ];
    }
}
