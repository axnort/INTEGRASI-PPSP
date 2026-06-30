<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class UpdatePresensiSiswaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'STATUS_PRESENSI_SISWA' => 'required|in:Hadir,Izin,Sakit,Alpha,H,I,S,A',
        ];
    }
}
