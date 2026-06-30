<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class StoreJabatanRequest extends FormRequest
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
            'deskripsi_jabatan' => ['required', 'string', 'max:100'],
            'is_valid_jabatan' => ['required', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'deskripsi_jabatan.required' => 'Deskripsi jabatan wajib diisi.',
            'deskripsi_jabatan.string' => 'Deskripsi jabatan harus berupa teks.',
            'deskripsi_jabatan.max' => 'Deskripsi jabatan tidak boleh lebih dari 100 karakter.',
            'is_valid_jabatan.required' => 'Status validasi jabatan wajib diisi.',
            'is_valid_jabatan.boolean' => 'Status validasi jabatan harus berupa nilai boolean (true/false).',
        ];
    }

    // public function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error('Validasi Error', 422, $validator->errors()));
    // }
}
