<?php

namespace App\Http\Requests\Keuangan;

use App\Models\Keuangan\RefTa;
use Illuminate\Foundation\Http\FormRequest;

class UpdateTahunAkademikRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('SEMESTER')) {
            $this->merge([
                'SEMESTER' => strtoupper((string) $this->input('SEMESTER')),
            ]);
        }
    }

    public function rules(): array
    {
        return [
            'TA' => [
                'sometimes',
                'required',
                'string',
                'max:10',
                'regex:/^\d{4}\/\d{4}$/',
                function ($attribute, $value, $fail) {
                    [$startYear, $endYear] = array_map('intval', explode('/', $value));

                    if ($endYear !== $startYear + 1) {
                        $fail('Tahun akademik harus memiliki tahun akhir satu tingkat di atas tahun awal, misalnya 2025/2026.');
                    }
                },
            ],
            'SEMESTER' => 'sometimes|required|string|in:GANJIL,GENAP',
            'IS_CURRENT' => 'sometimes|nullable|boolean',
        ];
    }

    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            if (
                !$this->has('TA') &&
                !$this->has('SEMESTER') &&
                !$this->has('IS_CURRENT')
            ) {
                $validator->errors()->add(
                    'general',
                    'Minimal satu field harus diisi untuk melakukan perubahan.'
                );

                return;
            }

            $id = $this->route('id');
            $record = RefTa::find($id);

            if (!$record) {
                return;
            }

            $finalTa = $this->input('TA', $record->TA);
            $finalSemester = strtoupper((string) $this->input('SEMESTER', $record->SEMESTER));

            $conflictExists = RefTa::query()
                ->where('TA', $finalTa)
                ->where('SEMESTER', $finalSemester)
                ->where('KODE_TA', '!=', $id)
                ->exists();

            if ($conflictExists) {
                $validator->errors()->add('SEMESTER', 'Semester untuk tahun akademik tersebut sudah digunakan.');
                return;
            }

            $otherSemesters = RefTa::query()
                ->where('TA', $finalTa)
                ->where('KODE_TA', '!=', $id)
                ->pluck('SEMESTER')
                ->map(fn ($item) => strtoupper((string) $item))
                ->filter()
                ->unique();

            if ($otherSemesters->count() >= 2 && !$otherSemesters->contains($finalSemester)) {
                $validator->errors()->add('TA', 'Tahun akademik tersebut sudah memiliki semester ganjil dan genap.');
            }
        });
    }

    public function messages(): array
    {
        return [
            'TA.required' => 'Tahun akademik wajib diisi.',
            'TA.string' => 'Tahun akademik harus berupa teks.',
            'TA.max' => 'Tahun akademik maksimal 10 karakter.',
            'TA.regex' => 'Tahun akademik harus berformat YYYY/YYYY, misalnya 2025/2026.',
            'SEMESTER.required' => 'Semester wajib diisi.',
            'SEMESTER.string' => 'Semester harus berupa teks.',
            'SEMESTER.in' => 'Semester harus bernilai GANJIL atau GENAP.',
            'IS_CURRENT.boolean' => 'Status aktif harus berupa nilai benar atau salah.',
        ];
    }
}
