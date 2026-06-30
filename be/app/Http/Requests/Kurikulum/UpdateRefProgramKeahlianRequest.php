<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class UpdateRefProgramKeahlianRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_KURIKULUM' => 'required|exists:mst_kurikulum,ID_KURIKULUM',
            'NAMA_PROG_KEAHLIAN' => 'required|string|max:255',
        ];
    }
}
