<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTrJadwalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_KELAS' => 'required|exists:mst_kelas,ID_KELAS',
            'NIP_KARYAWAN' => 'required|exists:mst_karyawan,NIP_KARYAWAN',
            'KODE_MAPEL' => 'required|exists:mst_mapel,KODE_MAPEL',
            'TGL_JADWAL' => 'required|date',
            'RUANGAN_MAPEL' => 'required|string|max:100',
            'JAM_MULAI_MAPEL' => 'required|date_format:H:i:s',
            'JAM_SELESAI_MAPEL' => 'required|date_format:H:i:s|after:JAM_MULAI_MAPEL',
            'REPEAT_MODE' => ['nullable', Rule::in(['none', 'daily', 'weekly'])],
            'REPEAT_UNTIL' => 'nullable|date',
            'REPEAT_DAYS' => 'nullable|array',
            'REPEAT_DAYS.*' => 'string',
        ];
    }
}
