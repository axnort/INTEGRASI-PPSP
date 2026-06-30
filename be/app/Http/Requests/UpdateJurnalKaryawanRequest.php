<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateJurnalKaryawanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ketugasan_karyawan' => 'sometimes|string|max:255',
            'minggu_karyawan' => 'sometimes|string|max:255',
            'detailJurnal' => 'sometimes|array|min:1',
            'detailJurnal.*.tgl_dt_karyawan' => 'required_with:detailJurnal|date',
            'detailJurnal.*.waktu_mulai_karyawan' => 'nullable|string',
            'detailJurnal.*.waktu_selesai_karyawan' => 'nullable|string',
            'detailJurnal.*.kegiatan_karyawan' => 'required_with:detailJurnal|string|max:255',
            'detailJurnal.*.indikator_karyawan' => 'nullable|string|max:255',
            'detailJurnal.*.status_kegiatan_karyawan' => 'nullable|string|max:100',
            'detailJurnal.*.saran_kegiatan_karyawan' => 'nullable|string|max:255',
            'detailJurnal.*.solusi_kegiatan_karyawan' => 'nullable|string|max:255',
            'detailJurnal.*.keterangan_kegiatan_karyawan' => 'nullable|string|max:255',
        ];
    }
}
