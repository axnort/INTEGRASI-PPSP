<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateRefPenerimaanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $id = $this->route('ref_penerimaan');

        return [
            'REF_ID_REF_PENERIMAAN' => [
                'nullable',
                'integer',
                'exists:ref_penerimaan,ID_REF_PENERIMAAN',
                function ($attribute, $value, $fail) {
                    $id = $this->route('ref_penerimaan');
                    if ($value !== null && (int) $value === (int) $id) {
                        $fail('Referensi penerimaan tidak boleh menjadi parent dari dirinya sendiri.');
                    }
                },
            ],

            'DESKRIPSI_REF_PENERIMAAN' => [
                'required',
                'string',
                'max:100',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'REF_ID_REF_PENERIMAAN.integer' => 'Jenis penerimaan harus berupa angka.',
            'REF_ID_REF_PENERIMAAN.exists' => 'Jenis penerimaan tidak valid.',
            'REF_ID_REF_PENERIMAAN.different' => 'Jenis penerimaan tidak boleh sama dengan ID referensi itu sendiri.',

            'DESKRIPSI_REF_PENERIMAAN.required' => 'Deskripsi referensi penerimaan wajib diisi.',
            'DESKRIPSI_REF_PENERIMAAN.string' => 'Deskripsi referensi penerimaan harus berupa teks.',
            'DESKRIPSI_REF_PENERIMAAN.max' => 'Deskripsi referensi penerimaan maksimal 100 karakter.',
        ];
    }
}
