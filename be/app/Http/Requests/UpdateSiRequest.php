<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

class UpdateSiRequest extends FormRequest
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
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        // Tangkap ID SI dari URL jika ada (contoh: PUT /api/si/5 -> $id_si = 5)
        // Pada saat store (POST), nilai ini akan null sehingga ignore tidak berlaku
        $id_si = $this->route('id_si');

        return [
            'deskripsi_si' => ['nullable', 'string', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'nama_si.required' => 'Nama SI wajib diisi.',
            'nama_si.string' => 'Nama SI harus berupa teks.',
            'nama_si.max' => 'Nama SI tidak boleh lebih dari 25 karakter.',
            'nama_si.unique' => 'Nama Sistem Informasi ini sudah terdaftar sebelumnya.',
            'deskripsi_si.string' => 'Deskripsi SI harus berupa teks.',
            'deskripsi_si.max' => 'Deskripsi SI tidak boleh lebih dari 100 karakter.',
        ];
    }

    // public function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error("Error Validasi", 422, $validator->errors()));
    // }
}
