<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePklSiswaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_SISWA_TETAP' => 'sometimes|required|integer|exists:mst_siswa,ID_SISWA_TETAP',
            'ID_MITRA_PKL' => 'sometimes|required|integer|exists:mitra_pkl,ID_MITRA_PKL',
            'NIP_KARYAWAN' => 'sometimes|required|string|max:20|exists:mst_karyawan,NIP_KARYAWAN',
            'KODE_TA' => 'sometimes|nullable|exists:ref_ta,KODE_TA',
            'STATUS_PKL_SISWA' => ['sometimes', 'required', 'string', Rule::in([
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
            'TGL_MULAI_PKL_SISWA' => 'sometimes|required|date',
            'TGL_SELESAI_PKL_SISWA' => 'sometimes|required|date|after_or_equal:TGL_MULAI_PKL_SISWA',
            'NILAI_PKL' => 'sometimes|required|numeric',
            'JUDUL_LAPORAN_PKL' => 'sometimes|nullable|string|max:255',
            'LINK_LAPORAN_PKL' => 'sometimes|nullable|string|max:255',
            'LINK_GAMBAR_MAP' => 'sometimes|nullable|string|max:255',
            'JARAK_KE_MITRA' => 'sometimes|nullable|numeric',
        ];
    }
}
