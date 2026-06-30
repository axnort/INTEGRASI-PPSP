<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class UpdateSiswaKelasRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_KELAS' => 'required|integer|exists:mst_kelas,ID_KELAS',
            'KODE_TA' => 'required|integer|exists:ref_ta,KODE_TA',
        ];
    }
}
