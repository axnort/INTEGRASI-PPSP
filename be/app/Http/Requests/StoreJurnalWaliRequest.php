<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreJurnalWaliRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'ketugasan_wali' => 'required|string',
            'minggu_wali' => 'required|string',
            'detailJurnal' => 'required|array|min:1',
            'detailJurnal.*.dt_tgl_jurnal_wali' => 'required|date',
            'detailJurnal.*.dt_program_wali' => 'required|string',
            'detailJurnal.*.dt_kegiatan_wali' => 'required|string',
            'detailJurnal.*.dt_indikator_wali' => 'nullable|string',
            'detailJurnal.*.dt_sasaran_wali' => 'nullable|string',
            'detailJurnal.*.dt_target_wali' => 'nullable|string',
            'detailJurnal.*.dt_kendala_wali' => 'nullable|string',
            'detailJurnal.*.dt_solusi_wali' => 'nullable|string',
            'detailJurnal.*.dt_saran_wali' => 'nullable|string',
            'detailJurnal.*.dt_ket_wali' => 'nullable|string',
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'ketugasan_wali.required' => 'Ketugasan wajib diisi',
            'minggu_wali.required' => 'Minggu wajib diisi',
            'detailJurnal.required' => 'Detail jurnal wajib diisi minimal 1 baris',
            'detailJurnal.min' => 'Detail jurnal wajib diisi minimal 1 baris',
            'detailJurnal.*.dt_tgl_jurnal_wali.required' => 'Tanggal jurnal wajib diisi',
            'detailJurnal.*.dt_program_wali.required' => 'Program wajib diisi',
            'detailJurnal.*.dt_kegiatan_wali.required' => 'Kegiatan wajib diisi',
        ];
    }
}
