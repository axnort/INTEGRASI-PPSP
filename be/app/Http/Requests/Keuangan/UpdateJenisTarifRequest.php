<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateJenisTarifRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'DESKRIPSI_JENIS_TARIF' => 'required|string|max:100',
        ];
    }

    public function messages(): array
    {
        return [
            'DESKRIPSI_JENIS_TARIF.required' => 'Deskripsi jenis tarif wajib diisi.',
            'DESKRIPSI_JENIS_TARIF.string'   => 'Deskripsi harus berupa teks.',
            'DESKRIPSI_JENIS_TARIF.max'      => 'Deskripsi maksimal 100 karakter.',
        ];
    }
}
