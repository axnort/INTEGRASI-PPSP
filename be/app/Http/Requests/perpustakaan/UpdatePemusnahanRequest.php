<?php

namespace App\Http\Requests\perpustakaan;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class UpdatePemusnahanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'KET_PEMUSNAHAN_BUKU' => ['sometimes', 'required', 'string', 'max:255'],
            'TGL_PEMUSNAHAN_BUKU' => [
                'sometimes',
                'required',
                'date',
                'before_or_equal:today',
            ],
            'IS_DELETE' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'KET_PEMUSNAHAN_BUKU.required' => 'Keterangan pemusnahan wajib diisi.',
            'KET_PEMUSNAHAN_BUKU.max' => 'Keterangan pemusnahan maksimal 255 karakter.',
            'TGL_PEMUSNAHAN_BUKU.required' => 'Tanggal pemusnahan wajib diisi.',
            'TGL_PEMUSNAHAN_BUKU.before_or_equal' => 'Tanggal pemusnahan tidak boleh melewati hari ini.',
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(
            ApiResponse::error('Error Validasi', 422, $validator->errors())
        );
    }
}
