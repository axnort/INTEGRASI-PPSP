<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class UpdatePkgRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'detail' => ['nullable', 'array', 'min:1'],
            'detail.*.id_mst_pkg' => ['required_with:detail', 'integer'],
            'detail.*.nilai_kompetensi_pkg' => ['required_with:detail', 'numeric'],
        ];
    }

    public function messages(): array
    {
        return [
            'detail.array' => 'Detail penilaian harus berupa array.',
            'detail.min' => 'Isi minimal satu item penilaian.',
        ];
    }

    // public function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error('Error Validasi', 422, $validator->errors()));
    // }
}
