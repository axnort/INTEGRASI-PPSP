<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use App\Models\Siswa;

class StorePengelolaanTagihanSiswaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_SISWA_TETAP'    => [
                'required',
                'integer',
                function ($attribute, $value, $fail) {
                    $siswa = Siswa::where('ID_SISWA_TETAP', $value)
                        ->first();

                    if (!$siswa) {
                        $fail('Data Siswa tidak ditemukan atau telah dihapus.');
                    }
                },
            ],
            'ID_JENIS_TAGIHAN'          => 'required|integer|exists:ref_jenis_tagihan,ID_JENIS_TAGIHAN',
            'BULAN_TAGIHAN_SISWA'       => 'required|string|max:25',
            'TAHUN_TAGIHAN_SISWA'       => 'required|string|max:4',
            'JUMLAH_TAGIHAN_SISWA'      => 'required|numeric|min:1',
            'STATUS_TAGIHAN_SISWA'      => 'required|string|max:100',
            'DUEDATETIME_TAGIHAN_SISWA' => 'required|date',
        ];
    }
}
