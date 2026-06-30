<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class UpdateTrLessonPlanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_ATP' => 'sometimes|exists:mst_arah_tujuan_pembelajaran,ID_ATP',
            'KODE_MAPEL' => 'sometimes|exists:mst_mapel,KODE_MAPEL',
            'ID_KELAS' => 'sometimes|exists:mst_kelas,ID_KELAS',
            'TGL_MULAI_LESSON_PLAN' => 'sometimes|date',
            'TGL_SELESAI_LESSON_PLAN' => 'sometimes|date|after_or_equal:TGL_MULAI_LESSON_PLAN',
            'MATERI_PELAJARAN' => 'sometimes|string',
            'STATUS_LESSON_PLAN' => 'sometimes|in:Draft,Validated',
            'NIP_VALIDATOR_LESSON_PLAN' => 'sometimes|string|max:20',
        ];
    }
}
