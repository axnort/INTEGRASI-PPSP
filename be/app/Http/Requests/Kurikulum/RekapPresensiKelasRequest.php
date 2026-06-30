<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class RekapPresensiKelasRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_KELAS' => 'nullable|exists:mst_kelas,ID_KELAS',
            'KODE_TA' => 'nullable|exists:ref_ta,KODE_TA',
            'export' => 'nullable|in:json,excel',
        ];
    }
}
