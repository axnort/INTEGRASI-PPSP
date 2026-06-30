<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePklSiswaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_SISWA_TETAP' => 'required|integer|exists:mst_siswa,ID_SISWA_TETAP',
            'ID_MITRA_PKL' => 'required|integer|exists:mitra_pkl,ID_MITRA_PKL',
            'NIP_KARYAWAN' => 'required|string|max:20|exists:mst_karyawan,NIP_KARYAWAN',
            'KODE_TA' => 'nullable|exists:ref_ta,KODE_TA',
            'STATUS_PKL_SISWA' => ['required', 'string', Rule::in([
                'Pengajuan',
                'Aktif',
                'Ditolak',
                'Dibatalkan',
                'Pengumpulan Laporan',
                'Laporan Terverifikasi',
                'Laporan Menunggu Validasi',
                'Laporan Menunggu Verifikasi',
                'Laporan Direvisi',
            ])],
            'TGL_MULAI_PKL_SISWA' => 'required|date',
            'TGL_SELESAI_PKL_SISWA' => 'required|date|after_or_equal:TGL_MULAI_PKL_SISWA',
            'NILAI_PKL' => 'required|numeric',
            'JUDUL_LAPORAN_PKL' => 'required|string|max:255',
            'LINK_LAPORAN_PKL' => 'required|string|max:255',
            'LINK_GAMBAR_MAP' => 'required|string|max:255',
            'JARAK_KE_MITRA' => 'required|numeric',
        ];
    }
}
