<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateJurnalGuruRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ketugasan_guru' => ['nullable', 'string', 'max:255'],
            'minggu_ke' => ['nullable', 'string', 'max:255'],
            'tanggal'    => ['nullable', 'date_format:Y-m-d'],
            'detailJurnal' => ['nullable', 'array'],
            'detailJurnal.*.id_lesson_plan' => ['nullable', 'integer', 'exists:tr_lesson_plan,ID_LESSON_PLAN'],
            'detailJurnal.*.dt_tgl_jurnal_guru' => ['nullable', 'date'],
            'detailJurnal.*.dt_waktu_mulai_guru' => ['nullable', 'string'],
            'detailJurnal.*.dt_waktu_selesai_guru' => ['nullable', 'string'],
            'detailJurnal.*.dt_kegiatan_guru' => ['nullable', 'string', 'max:255'],
            'detailJurnal.*.dt_indikator_guru' => ['nullable', 'string', 'max:255'],
            'detailJurnal.*.dt_target_guru' => ['nullable', 'string', 'max:255'],
            'detailJurnal.*.dt_kendala_guru' => ['nullable', 'string', 'max:255'],
            'detailJurnal.*.dt_solusi_guru' => ['nullable', 'string', 'max:255'],
            'detailJurnal.*.dt_ket_guru' => ['nullable', 'string', 'max:255'],
        ];
    }
}
