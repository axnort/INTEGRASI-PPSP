<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Foundation\Http\FormRequest;

class UpdateTahunAnggaranRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }
    public function rules()
    {
        $id = $this->route('id') ?? $this->route('tahun_anggaran');

        return [
            'DESKRIPSI_TAHUN_ANGGARAN' =>
                'required|string|max:100|unique:ref_tahun_anggaran,DESKRIPSI_TAHUN_ANGGARAN,' . $id . ',ID_TA_ANGGARAN',
            'IS_CURRENT' => 'required|boolean'
        ];
    }

    public function messages(): array
    {
        return [
            'DESKRIPSI_TAHUN_ANGGARAN.required' => 'Deskripsi tahun anggaran wajib diisi.',
            'DESKRIPSI_TAHUN_ANGGARAN.string'   => 'Deskripsi harus berupa teks.',
            'DESKRIPSI_TAHUN_ANGGARAN.max'      => 'Deskripsi maksimal 100 karakter.',
            'DESKRIPSI_TAHUN_ANGGARAN.unique'   => 'Deskripsi tahun anggaran sudah digunakan.',

            'IS_CURRENT.required' => 'Status current wajib diisi.',
            'IS_CURRENT.boolean'  => 'Status current harus berupa true/false.',
        ];
    }
}
