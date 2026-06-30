<?php

namespace App\Http\Requests\Kesiswaan;

use Illuminate\Foundation\Http\FormRequest;

class ForgotPasswordSiswaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email'],
        ];
    }

    public function messages(): array
    {
        return [
            'email.required' => 'Email siswa wajib diisi.',
            'email.string' => 'Email siswa harus berupa teks.',
            'email.email' => 'Format email siswa tidak valid.',
        ];
    }
}
