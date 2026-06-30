<?php

namespace App\Http\Requests\perpustakaan;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

class UpdateRefKoleksiRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $id = $this->route('id');

        return [
            'NO_KATEGORI_BUKU' => [
                'required',
                'string',
                'max:10',
                Rule::unique('ref_koleksi', 'NO_KATEGORI_BUKU')
                    ->ignore($id, 'ID_REF_KOLEKSI'),
            ],
            'DESKRIPSI_KATEGORI' => ['required', 'string', 'max:255'],
            'IS_DELETE' => ['nullable', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'NO_KATEGORI_BUKU.required' => 'Nomor kategori buku wajib diisi.',
            'NO_KATEGORI_BUKU.max' => 'Nomor kategori buku maksimal 10 karakter.',
            'NO_KATEGORI_BUKU.unique' => 'Nomor kategori buku sudah terdaftar.',
            'DESKRIPSI_KATEGORI.required' => 'Deskripsi kategori wajib diisi.',
            'DESKRIPSI_KATEGORI.max' => 'Deskripsi kategori maksimal 255 karakter.',
            'IS_DELETE.boolean' => 'Status data harus bernilai true atau false.',
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(
            ApiResponse::error('Error Validasi', 422, $validator->errors())
        );
    }
}
