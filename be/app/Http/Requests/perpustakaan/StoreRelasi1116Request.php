<?php

namespace App\Http\Requests\perpustakaan;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

class StoreRelasi1116Request extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_REF_KOLEKSI' => [
                'required',
                'integer',
                Rule::exists('ref_koleksi', 'ID_REF_KOLEKSI')
                    ->where('IS_DELETE', false),
                Rule::unique('relation_1116', 'ID_REF_KOLEKSI')
                    ->where(fn ($query) => $query->where('ISBN', $this->input('ISBN'))),
            ],
            'ISBN' => [
                'required',
                'string',
                'max:25',
                Rule::exists('mst_koleksi_buku', 'ISBN')
                    ->where('IS_DELETE', false),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'ID_REF_KOLEKSI.required' => 'Kategori koleksi wajib dipilih.',
            'ID_REF_KOLEKSI.exists' => 'Kategori koleksi tidak ditemukan atau tidak aktif.',
            'ID_REF_KOLEKSI.unique' => 'Buku sudah terhubung dengan kategori tersebut.',
            'ISBN.required' => 'ISBN wajib diisi.',
            'ISBN.exists' => 'Buku tidak ditemukan atau tidak aktif.',
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(
            ApiResponse::error('Error Validasi', 422, $validator->errors())
        );
    }
}
