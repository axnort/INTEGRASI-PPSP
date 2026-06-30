<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class VerifyPresensiSiswaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status_presensi' => ['required', 'in:HADIR,TIDAK HADIR,IZIN,SAKIT,TERLAMBAT'],
            'nip_validator' => ['nullable', 'string', 'max:20'],
        ];
    }
}
