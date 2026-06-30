<?php

namespace App\Http\Requests\Keuangan;

use App\Models\Keuangan\RefPm;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateRefPmRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $id = $this->route('id');

        return [
            'REF_ID_REF_PM' => [
                'sometimes',
                'nullable',
                'integer',
                function ($attribute, $value, $fail) use ($id) {
                    if ($value == $id) {
                        $fail('Referensi PM tidak boleh menjadi parent dari dirinya sendiri.');
                    }
                    if (!RefPm::find($value)) {
                        $fail('Parent referensi PM tidak ditemukan.');
                    }
                },
            ],
            'NAMA_PM' => [
                'sometimes',
                'required',
                'string',
                'max:25',
                Rule::unique('ref_pm', 'NAMA_PM')->ignore($id, 'ID_REF_PM'),
            ],
            'DESKRIPSI_PM' => 'sometimes|nullable|string|max:100',
        ];
    }

    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            if (
                !$this->has('REF_ID_REF_PM') &&
                !$this->has('NAMA_PM') &&
                !$this->has('DESKRIPSI_PM')
            ) {
                $validator->errors()->add(
                    'general',
                    'Minimal satu field harus diisi untuk melakukan perubahan.'
                );
            }
        });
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
