<?php

namespace App\Http\Requests\perpustakaan;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class SearchCpKoleksiRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:100'],
            'copy_id' => ['nullable', 'integer', 'min:1'],
            'status' => ['nullable', 'array'],
            'status.*' => ['string', 'max:100'],
            'for_peminjaman' => ['nullable', 'boolean'],
            'id_siswa_tetap' => ['nullable', 'integer', 'min:1'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:50'],
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(
            ApiResponse::error('Error Validasi', 422, $validator->errors())
        );
    }
}
