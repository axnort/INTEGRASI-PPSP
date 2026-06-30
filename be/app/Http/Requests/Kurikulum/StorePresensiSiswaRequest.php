<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class StorePresensiSiswaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_TR_JADWAL' => 'required|exists:tr_jadwal,ID_TR_JADWAL',
            'ID_SISWA_KELAS' => 'required|exists:siswa_kelas,ID_SISWA_KELAS',
            'STATUS_PRESENSI_SISWA' => 'required|in:Hadir,Izin,Sakit,Alpha,H,I,S,A',
        ];
    }
}
