<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class UpdateRefTaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('SEMESTER')) {
            $semester = match ((string) $this->SEMESTER) {
                '1' => 'Ganjil',
                '2' => 'Genap',
                default => $this->SEMESTER,
            };

            $this->merge([
                'SEMESTER' => $semester,
            ]);
        }
    }

    public function rules(): array
    {
        return [
            'TA' => ['required', 'string', 'max:10'],
            'SEMESTER' => ['required', 'in:Ganjil,Genap'],
            'IS_CURRENT' => ['required', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'TA.required' => 'Tahun ajaran wajib diisi.',
            'TA.max' => 'Tahun ajaran maksimal 10 karakter.',
            'SEMESTER.required' => 'Semester wajib diisi.',
            'SEMESTER.in' => 'Semester tidak valid.',
            'IS_CURRENT.required' => 'Status wajib diisi.',
            'IS_CURRENT.boolean' => 'Status tidak valid.',
        ];
    }
}
