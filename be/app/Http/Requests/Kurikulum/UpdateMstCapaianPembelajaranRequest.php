<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class UpdateMstCapaianPembelajaranRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'DESKRIPSI_CAP_PEMB' => ['required', 'string', 'max:254'],
            'ELEMEN_CAP_PEMB' => ['required', 'string', 'max:254'],
        ];
    }

    public function messages(): array
    {
        return [
            'DESKRIPSI_CAP_PEMB.required' => 'Deskripsi CP wajib diisi.',
            'DESKRIPSI_CAP_PEMB.max' => 'Deskripsi CP maksimal 254 karakter.',
            'ELEMEN_CAP_PEMB.required' => 'Elemen CP wajib diisi.',
            'ELEMEN_CAP_PEMB.max' => 'Elemen CP maksimal 254 karakter.',
        ];
    }
}
