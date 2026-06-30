<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class ListPresensiSiswaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'tanggal' => ['nullable', 'date_format:Y-m-d'],
            'id_siswa_tetap' => ['nullable', 'integer', 'exists:mst_siswa,ID_SISWA_TETAP'],
            'status_presensi' => ['nullable', 'string', 'max:50'],
        ];
    }
}
