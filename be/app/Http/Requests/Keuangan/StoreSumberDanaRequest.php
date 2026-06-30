<?php

namespace App\Http\Requests\Keuangan;

use App\Models\Keuangan\RefSumberDana;
use Illuminate\Foundation\Http\FormRequest;

class StoreSumberDanaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_REF_DANA' => [
                'nullable',
                'integer',
            ],
            'REF_ID_REF_DANA' => [
                'nullable',
                'integer',
                function ($attribute, $value, $fail) {
                    if ($value === null) {
                        return;
                    }

                    if (!RefSumberDana::find($value)) {
                        $fail('Parent sumber dana tidak ditemukan.');
                    }
                },
            ],
            'DESKRIPSI_SUMBER_DANA' => 'required|string|max:100',
        ];
    }

    public function messages(): array
    {
        return [
            'ID_REF_DANA.integer' => 'ID sumber dana harus berupa angka.',
            'REF_ID_REF_DANA.integer' => 'Parent sumber dana harus berupa angka.',
            'DESKRIPSI_SUMBER_DANA.required' => 'Deskripsi sumber dana wajib diisi.',
            'DESKRIPSI_SUMBER_DANA.max' => 'Deskripsi sumber dana maksimal 100 karakter.',
        ];
    }
}
