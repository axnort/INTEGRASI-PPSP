<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class ValidateTrLessonPlanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'STATUS_LESSON_PLAN' => 'required|in:Validated,Menunggu,Ditolak',
            'NIP_VALIDATOR_LESSON_PLAN' => 'nullable|string|max:20',
        ];
    }
}
