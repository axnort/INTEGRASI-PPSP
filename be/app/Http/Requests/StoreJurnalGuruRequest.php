<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreJurnalGuruRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'tanggal'    => ['required', 'date_format:Y-m-d'],
            'ketugasan_guru' => ['nullable', 'string', 'max:255'],
            'minggu_ke' => ['nullable', 'string', 'max:255'],
            'from_id_jurnal_mengajar' => ['nullable', 'integer', 'exists:tr_jurnal_mengajar,ID_JURNAL_MENGAJAR'],
            'detailJurnal' => ['array'],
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

    public function messages(): array
    {
        return [
            'tanggal.required'    => 'Tanggal jurnal wajib diisi.',
            'tanggal.date_format' => 'Format tanggal harus YYYY-MM-DD.',
        ];
    }
}
