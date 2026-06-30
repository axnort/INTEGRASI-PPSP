<?php

namespace App\Http\Requests\Kesiswaan;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateKategoriPelanggaranRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('NAMA_KAT_PELANGGARAN') || $this->has('jenis_pelanggaran') || $this->has('JENIS_PELANGGARAN')) {
            $this->merge([
                'NAMA_KAT_PELANGGARAN' => strip_tags(trim($this->input('NAMA_KAT_PELANGGARAN', $this->input('jenis_pelanggaran', $this->input('JENIS_PELANGGARAN'))))),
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
            'NAMA_KAT_PELANGGARAN' => [
                'sometimes',
                'required',
                'string',
                'max:100',
                Rule::unique('ref_kat_pelanggaran', 'NAMA_KAT_PELANGGARAN')->ignore($kategoriId, 'ID_REF_KAT_PELANGGARAN'),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'NAMA_KAT_PELANGGARAN.required' => 'Jenis pelanggaran wajib diisi',
            'NAMA_KAT_PELANGGARAN.string' => 'Jenis pelanggaran tidak valid',
            'NAMA_KAT_PELANGGARAN.max' => 'Jenis pelanggaran maksimal 100 karakter',
            'NAMA_KAT_PELANGGARAN.unique' => 'Nama kategori pelanggaran ini sudah digunakan oleh kategori lain',
        ];
    }

    public function attributes(): array
    {
        return [
            'NAMA_KAT_PELANGGARAN' => 'jenis pelanggaran',
        ];
    }
}
