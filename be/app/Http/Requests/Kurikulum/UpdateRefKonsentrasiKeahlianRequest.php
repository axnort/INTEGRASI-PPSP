<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class UpdateRefKonsentrasiKeahlianRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_PROG_KEAHLIAN' => 'required|exists:ref_program_keahlian,ID_PROG_KEAHLIAN',
            'NAMA_KONSENTRASI_KEAHLIAN' => 'required|string|max:255',
        ];
    }
}
