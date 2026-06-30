<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class SubmitMitraPklRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'NAMA_MITRA_PKL' => 'required|string|max:100',
            'ALAMAT_MITRA_PKL' => 'required|string',
            'NO_TELP_MITRA_PKL' => 'required|string|max:20',
        ];
    }
}
