<?php

namespace App\Http\Requests\Kesiswaan;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateKategoriPrestasiRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('NAMA_KAT_PRESTASI') || $this->has('jenis_prestasi') || $this->has('JENIS_PRESTASI')) {
            $this->merge([
                'NAMA_KAT_PRESTASI' => strip_tags(trim($this->input('NAMA_KAT_PRESTASI', $this->input('jenis_prestasi', $this->input('JENIS_PRESTASI'))))),
            ]);
        }
    }

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $kategoriId = $this->route('id');

        return [
            'NAMA_KAT_PRESTASI' => [
                'sometimes',
                'required',
                'string',
                'max:100',
                Rule::unique('ref_kategori_prestasi', 'NAMA_KAT_PRESTASI')->ignore($kategoriId, 'ID_REF_KAT_PRESTASI'),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'NAMA_KAT_PRESTASI.required' => 'Jenis prestasi wajib diisi',
            'NAMA_KAT_PRESTASI.string' => 'Jenis prestasi tidak valid',
            'NAMA_KAT_PRESTASI.max' => 'Jenis prestasi maksimal 100 karakter',
            'NAMA_KAT_PRESTASI.unique' => 'Nama kategori prestasi ini sudah digunakan oleh kategori lain',
        ];
    }

    public function attributes(): array
    {
        return [
            'NAMA_KAT_PRESTASI' => 'jenis prestasi',
        ];
    }
}
