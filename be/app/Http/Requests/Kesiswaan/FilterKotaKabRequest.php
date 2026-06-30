<?php

namespace App\Http\Requests\Kesiswaan;

use Illuminate\Foundation\Http\FormRequest;

class FilterKotaKabRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_PROVINSI' => ['required', 'integer', 'exists:ref_provinsi,ID_PROVINSI'],
        ];
    }
}
