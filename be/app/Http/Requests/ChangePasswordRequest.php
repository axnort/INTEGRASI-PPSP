<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use App\Rules\StrongPassword;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class ChangePasswordRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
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

    // public function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error('Error Validasi', 422, $validator->errors()));
    // }
}
