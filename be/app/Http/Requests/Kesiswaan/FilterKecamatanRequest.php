<?php

namespace App\Http\Requests\Kesiswaan;

use Illuminate\Foundation\Http\FormRequest;

class FilterKecamatanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_KOTA_KAB' => ['required', 'integer', 'exists:ref_kota_kab,ID_KOTA_KAB'],
        ];
    }
}
