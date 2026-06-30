<?php

namespace App\Http\Requests\perpustakaan;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class UpdateRelasi1116Request extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $originalCategoryId = $this->route('id_ref_koleksi');
        $originalIsbn = $this->route('isbn');

        return [
            'ID_REF_KOLEKSI' => [
                'required',
                'integer',
                Rule::exists('ref_koleksi', 'ID_REF_KOLEKSI')
                    ->where('IS_DELETE', false),
            ],
            'ISBN' => [
                'required',
                'string',
                'max:25',
                Rule::exists('mst_koleksi_buku', 'ISBN')
                    ->where('IS_DELETE', false),
                function (string $attribute, mixed $value, \Closure $fail) use (
                    $originalCategoryId,
                    $originalIsbn
                ): void {
                    $duplicateExists = DB::table('relation_1116')
                        ->where('ID_REF_KOLEKSI', $this->input('ID_REF_KOLEKSI'))
                        ->where('ISBN', $value)
                        ->where(function ($query) use ($originalCategoryId, $originalIsbn) {
                            $query->where('ID_REF_KOLEKSI', '<>', $originalCategoryId)
                                ->orWhere('ISBN', '<>', $originalIsbn);
                        })
                        ->exists();

                    if ($duplicateExists) {
                        $fail('Buku sudah terhubung dengan kategori tersebut.');
                    }
                },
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
