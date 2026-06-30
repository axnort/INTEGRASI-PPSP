<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class StoreTrLessonPlanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_ATP' => 'required|exists:mst_arah_tujuan_pembelajaran,ID_ATP',
            'KODE_MAPEL' => 'required|exists:mst_mapel,KODE_MAPEL',
            'ID_KELAS' => 'required|exists:mst_kelas,ID_KELAS',
            'TGL_MULAI_LESSON_PLAN' => 'required|date',
            'TGL_SELESAI_LESSON_PLAN' => 'required|date|after_or_equal:TGL_MULAI_LESSON_PLAN',
            'MATERI_PELAJARAN' => 'required|string',
            'NIP_VALIDATOR_LESSON_PLAN' => 'nullable|string|max:20',
        ];
    }

    protected function failedValidation(\Illuminate\Contracts\Validation\Validator $validator)
    {
        \Illuminate\Support\Facades\Log::error('Validation failed for StoreTrLessonPlanRequest', [
            'input' => $this->all(),
            'errors' => $validator->errors()->toArray(),
        ]);
        parent::failedValidation($validator);
    }
}

