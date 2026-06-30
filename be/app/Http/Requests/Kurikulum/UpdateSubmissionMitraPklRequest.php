<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class UpdateSubmissionMitraPklRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'NAMA_MITRA_PKL' => 'sometimes|string|max:100',
            'ALAMAT_MITRA_PKL' => 'sometimes|string',
            'NO_TELP_MITRA_PKL' => 'sometimes|string|max:20',
        ];
    }
}
