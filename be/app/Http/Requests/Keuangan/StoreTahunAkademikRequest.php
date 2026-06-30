<?php

namespace App\Http\Requests\Keuangan;

use App\Models\Keuangan\RefTa;
use Illuminate\Foundation\Http\FormRequest;

class StoreTahunAkademikRequest extends FormRequest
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
                'required',
                'string',
                'max:10',
                'regex:/^\d{4}\/\d{4}$/',
                function ($attribute, $value, $fail) {
                    [$startYear, $endYear] = array_map('intval', explode('/', $value));

                    if ($endYear !== $startYear + 1) {
                        $fail('Tahun akademik harus memiliki tahun akhir satu tingkat di atas tahun awal, misalnya 2025/2026.');
                        return;
                    }

                    $semester = strtoupper((string) $this->input('SEMESTER'));

                    $existingSemesters = RefTa::query()
                        ->where('TA', $value)
                        ->pluck('SEMESTER')
                        ->map(fn ($item) => strtoupper((string) $item))
                        ->filter()
                        ->values();

                    if ($existingSemesters->contains($semester)) {
                        $fail('Semester untuk tahun akademik tersebut sudah digunakan.');
                        return;
                    }

                    if ($existingSemesters->count() >= 2) {
                        $fail('Tahun akademik tersebut sudah memiliki semester ganjil dan genap.');
                    }
                },
            ],
            'SEMESTER' => 'required|string|in:GANJIL,GENAP',
            'IS_CURRENT' => 'nullable|boolean',
        ];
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
