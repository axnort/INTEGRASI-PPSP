<?php

namespace App\Http\Requests\perpustakaan;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class IndexPemusnahanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'is_delete' => ['nullable', 'boolean'],
            'tanggal_awal' => ['nullable', 'date'],
            'tanggal_akhir' => ['nullable', 'date', 'after_or_equal:tanggal_awal'],
            'id_cp_koleksi' => [
                'nullable',
                'integer',
                'exists:cp_koleksi,ID_CP_KOLEKSI',
            ],
            'isbn' => ['nullable', 'string', 'max:25'],
            'judul' => ['nullable', 'string', 'max:255'],
            'pengarang' => ['nullable', 'string', 'max:255'],
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(
            ApiResponse::error('Error Validasi', 422, $validator->errors())
        );
    }
}
