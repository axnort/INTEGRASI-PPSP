<?php

namespace App\Http\Requests\Kesiswaan;

use Illuminate\Foundation\Http\FormRequest;

class InputHasilWawancaraRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge([
            'HASIL_WAWANCARA' => $this->HASIL_WAWANCARA
                ? strip_tags(trim($this->HASIL_WAWANCARA))
                : null,
        ]);
    }

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'HASIL_WAWANCARA' => 'required|string|max:500',
        ];
    }

    public function messages(): array
    {
        return [
            'HASIL_WAWANCARA.required' => 'Hasil wawancara wajib diisi.',
            'HASIL_WAWANCARA.string' => 'Hasil wawancara tidak valid.',
            'HASIL_WAWANCARA.max' => 'Hasil wawancara maksimal 500 karakter.',
        ];
    }

    public function attributes(): array
    {
        return [
            'HASIL_WAWANCARA' => 'hasil wawancara',
        ];
    }
}
