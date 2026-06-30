<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class StorePresensiJadwalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'presensi' => 'required|array|min:1',
            'presensi.*.ID_SISWA_KELAS' => 'required|exists:siswa_kelas,ID_SISWA_KELAS',
            'presensi.*.STATUS_PRESENSI_SISWA' => 'required|in:Hadir,Izin,Sakit,Alpha,H,I,S,A',
        ];
    }
}
