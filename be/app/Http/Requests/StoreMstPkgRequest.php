<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class StoreMstPkgRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'nama_kompetensi_pkg' => ['required', 'string', 'max:255'],
            'jenis_kompetensi_pkg' => ['required', 'string', 'max:100'],
            'bobot_kompetensi_pkg' => ['required', 'numeric'],
        ];
    }

    public function messages(): array
    {
        return [
            'nama_kompetensi_pkg.required' => 'Nama kompetensi PKG wajib diisi.',
            'jenis_kompetensi_pkg.required' => 'Jenis kompetensi wajib diisi.',
        ];
    }

    // public function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error('Error Validasi', 422, $validator->errors()));
    // }
}
