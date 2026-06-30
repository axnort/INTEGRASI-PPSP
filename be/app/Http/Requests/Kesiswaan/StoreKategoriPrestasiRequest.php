<?php

namespace App\Http\Requests\Kesiswaan;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreKategoriPrestasiRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge([
            'NAMA_KAT_PRESTASI' => strip_tags(trim($this->input('NAMA_KAT_PRESTASI', $this->input('jenis_prestasi', $this->input('JENIS_PRESTASI'))))),
        ]);
    }

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'NAMA_KAT_PRESTASI' => [
                'required',
                'string',
                'max:100',
                Rule::unique('ref_kategori_prestasi', 'NAMA_KAT_PRESTASI'),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'NAMA_KAT_PRESTASI.required' => 'Jenis prestasi wajib diisi',
            'NAMA_KAT_PRESTASI.string' => 'Jenis prestasi tidak valid',
            'NAMA_KAT_PRESTASI.max' => 'Jenis prestasi maksimal 100 karakter',
            'NAMA_KAT_PRESTASI.unique' => 'Jenis prestasi ini sudah terdaftar di sistem',
        ];
    }

    public function attributes(): array
    {
        return [
            'NAMA_KAT_PRESTASI' => 'jenis prestasi',
        ];
    }
}
