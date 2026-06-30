<?php

namespace App\Http\Requests\Kesiswaan;

use App\Rules\StrongPassword;
use Illuminate\Foundation\Http\FormRequest;

class ChangePasswordCalonSiswaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'password_lama' => ['required', 'string'],
            'password_baru' => ['required', 'string', 'confirmed', new StrongPassword()],
            'password_baru_confirmation' => ['required', 'string'],
        ];
    }

    public function messages(): array
    {
        return [
            'password_lama.required' => 'Password lama wajib diisi.',
            'password_lama.string' => 'Password lama harus berupa teks.',
            'password_baru.required' => 'Password baru wajib diisi.',
            'password_baru.string' => 'Password baru harus berupa teks.',
            'password_baru.confirmed' => 'Konfirmasi password baru tidak sesuai.',
            'password_baru_confirmation.required' => 'Konfirmasi password baru wajib diisi.',
            'password_baru_confirmation.string' => 'Konfirmasi password baru harus berupa teks.',
        ];
    }
}
