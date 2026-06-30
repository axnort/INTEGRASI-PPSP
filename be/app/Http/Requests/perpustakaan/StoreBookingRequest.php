<?php

namespace App\Http\Requests\perpustakaan;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class StoreBookingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_CP_KOLEKSI' => [
                'required',
                'integer',
                'exists:cp_koleksi,ID_CP_KOLEKSI',
            ],
            'ID_SISWA_TETAP' => [
                'nullable',
                'integer',
                'exists:mst_siswa,ID_SISWA_TETAP',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'ID_CP_KOLEKSI.required' => 'Copy koleksi wajib dipilih.',
            'ID_CP_KOLEKSI.integer' => 'ID copy koleksi harus berupa angka.',
            'ID_CP_KOLEKSI.exists' => 'Copy koleksi tidak ditemukan.',
            'ID_SISWA_TETAP.integer' => 'ID siswa harus berupa angka.',
            'ID_SISWA_TETAP.exists' => 'Data siswa tidak ditemukan.',
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(
            ApiResponse::error('Error Validasi', 422, $validator->errors())
        );
    }
}
