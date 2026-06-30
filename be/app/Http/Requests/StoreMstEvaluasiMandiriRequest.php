<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class StoreMstEvaluasiMandiriRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'nama_kompetensi_evaluasi' => ['required', 'string', 'max:255'],
            'is_valid_eval' => ['nullable', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'nama_kompetensi_evaluasi.required' => 'Nama kompetensi wajib diisi.',
        ];
    }

    // public function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error('Error Validasi', 422, $validator->errors()));
    // }
}
