<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Foundation\Http\FormRequest;

class UpdateRefJenisTagihanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'DESKRIPSI_JENIS_TAGIHAN' => 'required|string|max:100|unique:ref_jenis_tagihan,DESKRIPSI_JENIS_TAGIHAN,' . $this->route('id') . ',ID_JENIS_TAGIHAN',
        ];
    }

    public function messages(): array
    {
        return [
            'DESKRIPSI_JENIS_TAGIHAN.required' => 'Deskripsi jenis tagihan wajib diisi.',
            'DESKRIPSI_JENIS_TAGIHAN.string' => 'Deskripsi harus berupa teks.',
            'DESKRIPSI_JENIS_TAGIHAN.max' => 'Deskripsi maksimal 100 karakter.',
            'DESKRIPSI_JENIS_TAGIHAN.unique' => 'Jenis tagihan ini sudah ada.',
        ];
    }
}
