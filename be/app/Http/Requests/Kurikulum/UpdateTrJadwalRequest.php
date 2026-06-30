<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateTrJadwalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_KELAS' => 'sometimes|exists:mst_kelas,ID_KELAS',
            'NIP_KARYAWAN' => 'sometimes|exists:mst_karyawan,NIP_KARYAWAN',
            'KODE_MAPEL' => 'sometimes|exists:mst_mapel,KODE_MAPEL',
            'TGL_JADWAL' => 'sometimes|date',
            'RUANGAN_MAPEL' => 'sometimes|string|max:100',
            'JAM_MULAI_MAPEL' => 'sometimes|date_format:H:i:s',
            'JAM_SELESAI_MAPEL' => 'sometimes|date_format:H:i:s|after:JAM_MULAI_MAPEL',
            'APPLY_SCOPE' => ['nullable', Rule::in(['single', 'series'])],
        ];
    }
}
