<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Foundation\Http\FormRequest;

class UpdatePengelolaanTagihanSiswaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
{
    return [
        'ID_SISWA_TETAP'            => 'nullable|integer|exists:mst_siswa,ID_SISWA_TETAP',
        'ID_JENIS_TAGIHAN'          => 'nullable|integer|exists:ref_jenis_tagihan,ID_JENIS_TAGIHAN',
        'BULAN_TAGIHAN_SISWA'       => 'nullable|string|max:25',
        'TAHUN_TAGIHAN_SISWA'       => 'nullable|string|max:4',
        'JUMLAH_TAGIHAN_SISWA'      => 'nullable|numeric|min:1',
        'STATUS_TAGIHAN_SISWA'      => 'nullable|string|max:100',
        'DUEDATETIME_TAGIHAN_SISWA' => 'nullable|date',
    ];
}
}
