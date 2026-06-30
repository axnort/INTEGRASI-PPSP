<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class UpdateMstEvaluasiMandiriRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'nama_kompetensi_evaluasi' => ['sometimes', 'string', 'max:255'],
            'is_valid_eval' => ['sometimes', 'boolean'],
            'is_delete' => ['sometimes', 'boolean'],
        ];
    }

    // public function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error('Error Validasi', 422, $validator->errors()));
    // }
}
