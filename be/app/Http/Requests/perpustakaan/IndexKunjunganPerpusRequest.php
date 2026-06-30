<?php

namespace App\Http\Requests\perpustakaan;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class IndexKunjunganPerpusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:100'],
            'tanggal' => ['nullable', 'date'],
            'id_kelas' => ['nullable', 'integer', 'exists:mst_kelas,ID_KELAS'],
            'sort_by' => [
                'nullable',
                'string',
                'in:ID_KUNJUNGAN,START_KUNJUNGAN,END_KUNJUNGAN,nama,nisn',
            ],
            'sort_direction' => ['nullable', 'string', 'in:asc,desc,ASC,DESC'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(
            ApiResponse::error('Error Validasi', 422, $validator->errors())
        );
    }
}
