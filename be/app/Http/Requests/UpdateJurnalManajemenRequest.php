<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateJurnalManajemenRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ketugasan_manajemen' => 'sometimes|string',
            'minggu_manajemen' => 'sometimes|string',
            'detailJurnal' => 'sometimes|array|min:1',
            'detailJurnal.*.dt_tgl_jurnal_manajemen' => 'required_with:detailJurnal|date',
            'detailJurnal.*.dt_program_manajemen' => 'required_with:detailJurnal|string|max:255',
            'detailJurnal.*.dt_kegiatan_manajemen' => 'required_with:detailJurnal|string',
            'detailJurnal.*.dt_indikator_manajemen' => 'nullable|string',
            'detailJurnal.*.dt_sasaran_manajemen' => 'nullable|string',
            'detailJurnal.*.dt_target_manajemen' => 'nullable|string',
            'detailJurnal.*.dt_kendala_manajemen' => 'nullable|string',
            'detailJurnal.*.dt_saran_manajemen' => 'nullable|string',
            'detailJurnal.*.dt_solusi_manajemen' => 'nullable|string',
            'detailJurnal.*.dt_ket_manajemen' => 'nullable|string',
        ];
    }
}
