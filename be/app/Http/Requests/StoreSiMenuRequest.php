<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class StoreSiMenuRequest extends FormRequest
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
            'id_si' => ['required', 'exists:mst_si,ID_SI'],
            'nama_menu' => ['required', 'string', 'max:25'],
            'deskripsi_menu' => ['required', 'string', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'id_si.required' => 'ID SI wajib diisi.',
            'id_si.exists' => 'ID SI tidak ditemukan.',
            'nama_menu.required' => 'Nama menu wajib diisi.',
            'nama_menu.string' => 'Nama menu harus berupa string.',
            'nama_menu.max' => 'Nama menu maksimal 25 karakter.',
            'deskripsi_menu.required' => 'Deskripsi menu wajib diisi.',
            'deskripsi_menu.string' => 'Deskripsi menu harus berupa string.',
            'deskripsi_menu.max' => 'Deskripsi menu maksimal 100 karakter.',
        ];
    }

    // public function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error("Error Validasi", 422, $validator->errors()));
    // }
}
