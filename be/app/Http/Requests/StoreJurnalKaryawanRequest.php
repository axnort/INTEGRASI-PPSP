<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreJurnalKaryawanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ketugasan_karyawan' => 'required|string|max:255',
            'minggu_karyawan' => 'required|string|max:255',
            'from_id_tr_jurnal_karyawan' => ['nullable', 'integer', 'exists:tr_jurnal_karyawan,ID_TR_JURNAL_KARYAWAN'],
            'detailJurnal' => 'required|array|min:1',
            'detailJurnal.*.tgl_dt_karyawan' => 'required|date',
            'detailJurnal.*.waktu_mulai_karyawan' => 'nullable|string',
            'detailJurnal.*.waktu_selesai_karyawan' => 'nullable|string',
            'detailJurnal.*.kegiatan_karyawan' => 'required|string|max:255',
            'detailJurnal.*.indikator_karyawan' => 'nullable|string|max:255',
            'detailJurnal.*.status_kegiatan_karyawan' => 'nullable|string|max:100',
            'detailJurnal.*.saran_kegiatan_karyawan' => 'nullable|string|max:255',
            'detailJurnal.*.solusi_kegiatan_karyawan' => 'nullable|string|max:255',
            'detailJurnal.*.keterangan_kegiatan_karyawan' => 'nullable|string|max:255',
        ];
    }

    public function messages(): array
    {
        return [
            'ketugasan_karyawan.required' => 'Ketugasan karyawan harus diisi',
            'minggu_karyawan.required' => 'Minggu karyawan harus diisi',
            'detailJurnal.required' => 'Detail jurnal harus ada minimal 1',
            'detailJurnal.*.tgl_dt_karyawan.required' => 'Tanggal jurnal harus diisi',
            'detailJurnal.*.kegiatan_karyawan.required' => 'Kegiatan karyawan harus diisi',
        ];
    }
}
