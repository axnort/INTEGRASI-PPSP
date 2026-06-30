<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Override;

class AcakJadwalRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'tanggal_penilaian' => ['required', 'date_format:Y-m-d']
        ];
    }

    #[Override]
    public function messages()
    {
        return [
            'tanggal_penilaian.required' => 'Wajib menyertakan tanggal penilaian',
            'tanggal_penilaian.date_format' => 'Format tanggal tidak sesuai'
        ];
    }
}
