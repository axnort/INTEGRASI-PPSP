<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class LoginRequest extends FormRequest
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
            'nip_karyawan' => ['required', 'string'],
            'password_karyawan' => ['required', 'string'],
        ];
    }

    public function messages(): array
    {
        return [
            'nip_karyawan.required' => 'NIP wajib diisi.',
            'nip_karyawan.string' => 'NIP harus berupa teks.',
            'password_karyawan.required' => 'Password wajib diisi.',
            'password_karyawan.string' => 'Password harus berupa teks.',
        ];
    }

    // public function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error("Error Validasi", 422, $validator->errors()));
    // }
}
