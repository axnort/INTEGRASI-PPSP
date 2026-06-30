<?php

namespace App\Http\Requests\Kesiswaan;

use Illuminate\Foundation\Http\FormRequest;

class ForgotPasswordCalonSiswaRequest extends FormRequest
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
            'email.required' => 'Email calon siswa wajib diisi.',
            'email.string' => 'Email calon siswa harus berupa teks.',
            'email.email' => 'Format email calon siswa tidak valid.',
        ];
    }
}
