<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreJurnalManajemenRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ketugasan_manajemen' => 'required|string',
            'minggu_manajemen' => 'required|string',
            'detailJurnal' => 'required|array|min:1',
            'detailJurnal.*.dt_tgl_jurnal_manajemen' => 'required|date',
            'detailJurnal.*.dt_program_manajemen' => 'required|string|max:255',
            'detailJurnal.*.dt_kegiatan_manajemen' => 'required|string',
            'detailJurnal.*.dt_indikator_manajemen' => 'nullable|string',
            'detailJurnal.*.dt_sasaran_manajemen' => 'nullable|string',
            'detailJurnal.*.dt_target_manajemen' => 'nullable|string',
            'detailJurnal.*.dt_kendala_manajemen' => 'nullable|string',
            'detailJurnal.*.dt_saran_manajemen' => 'nullable|string',
            'detailJurnal.*.dt_solusi_manajemen' => 'nullable|string',
            'detailJurnal.*.dt_ket_manajemen' => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return [
            'ketugasan_manajemen.required' => 'Ketugasan manajemen harus diisi',
            'minggu_manajemen.required' => 'Minggu manajemen harus diisi',
            'detailJurnal.required' => 'Detail jurnal harus ada minimal 1',
            'detailJurnal.*.dt_tgl_jurnal_manajemen.required' => 'Tanggal jurnal harus diisi',
            'detailJurnal.*.dt_program_manajemen.required' => 'Program manajemen harus diisi',
            'detailJurnal.*.dt_kegiatan_manajemen.required' => 'Kegiatan manajemen harus diisi',
        ];
    }
}
