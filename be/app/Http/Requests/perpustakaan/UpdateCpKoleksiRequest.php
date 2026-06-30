<?php

namespace App\Http\Requests\perpustakaan;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class UpdateCpKoleksiRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'STATUS_BUKU' => ['sometimes', 'required', 'string', 'max:100'],
            'ID_MST_LAPORAN' => [
                'nullable',
                'integer',
                'exists:mst_koleksi_laporan,ID_MST_LAPORAN',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'STATUS_BUKU.required' => 'Status copy koleksi wajib diisi.',
            'STATUS_BUKU.max' => 'Status copy koleksi maksimal 100 karakter.',
            'ID_MST_LAPORAN.exists' => 'Koleksi laporan tidak ditemukan.',
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(
            ApiResponse::error('Error Validasi', 422, $validator->errors())
        );
    }
}
