<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Foundation\Http\FormRequest;

class StoreRefPenerimaanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'REF_ID_REF_PENERIMAAN' => ['nullable', 'integer', 'exists:ref_penerimaan,ID_REF_PENERIMAAN'],
            'DESKRIPSI_REF_PENERIMAAN' => ['required', 'string', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'REF_ID_REF_PENERIMAAN.integer' => 'Jenis penerimaan harus berupa angka.',
            'REF_ID_REF_PENERIMAAN.exists' => 'Jenis penerimaan tidak valid.',

            'DESKRIPSI_REF_PENERIMAAN.required' => 'Deskripsi referensi penerimaan wajib diisi.',
            'DESKRIPSI_REF_PENERIMAAN.max' => 'Deskripsi referensi penerimaan maksimal 100 karakter.',
        ];
    }
}
