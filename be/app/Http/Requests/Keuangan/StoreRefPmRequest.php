<?php

namespace App\Http\Requests\Keuangan;

use App\Models\Keuangan\RefPm;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRefPmRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'REF_ID_REF_PM' => [
                'nullable',
                'integer',
                function ($attribute, $value, $fail) {
                    if (!RefPm::find($value)) {
                        $fail('Parent referensi PM tidak ditemukan.');
                    }
                },
            ],
            'NAMA_PM' => [
                'required',
                'string',
                'max:25',
                Rule::unique('ref_pm', 'NAMA_PM'),
            ],
            'DESKRIPSI_PM' => 'nullable|string|max:100',
        ];
    }

    public function messages(): array
    {
        return [
            'REF_ID_REF_PM.integer' => 'ID parent referensi PM harus berupa angka.',
            'NAMA_PM.required' => 'Nama standar/indikator mutu wajib diisi.',
            'NAMA_PM.string' => 'Nama standar/indikator mutu harus berupa teks.',
            'NAMA_PM.max' => 'Nama standar/indikator mutu maksimal 25 karakter.',
            'NAMA_PM.unique' => 'Nama standar/indikator mutu sudah digunakan.',
            'DESKRIPSI_PM.string' => 'Deskripsi referensi PM harus berupa teks.',
            'DESKRIPSI_PM.max' => 'Deskripsi referensi PM maksimal 100 karakter.',
        ];
    }
}
