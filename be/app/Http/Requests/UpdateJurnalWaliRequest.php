<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateJurnalWaliRequest extends FormRequest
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
            'ketugasan_wali' => 'sometimes|string',
            'minggu_wali' => 'sometimes|string',
            'detailJurnal' => 'sometimes|array|min:1',
            'detailJurnal.*.dt_tgl_jurnal_wali' => 'sometimes|date',
            'detailJurnal.*.dt_program_wali' => 'sometimes|string',
            'detailJurnal.*.dt_kegiatan_wali' => 'sometimes|string',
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
            'detailJurnal.*.dt_tgl_jurnal_wali.date' => 'Format tanggal tidak valid',
            'detailJurnal.*.dt_program_wali.string' => 'Program harus berupa teks',
            'detailJurnal.*.dt_kegiatan_wali.string' => 'Kegiatan harus berupa teks',
        ];
    }
}
