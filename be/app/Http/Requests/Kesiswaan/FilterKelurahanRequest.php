<?php

namespace App\Http\Requests\Kesiswaan;

use Illuminate\Foundation\Http\FormRequest;

class FilterKelurahanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_KECAMATAN' => ['required', 'integer', 'exists:ref_kecamatan,ID_KECAMATAN'],
        ];
    }
}
