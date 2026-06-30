<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateSingleSchedule extends FormRequest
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
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'nip_penilai' => ['required', 'string'],
            'tanggal'     => ['nullable', 'date_format:Y-m-d'],
        ];
    }

    /**
     * Get the validation error messages.
     */
    public function messages(): array
    {
        return [
            'nip_penilai.required' => 'NIP Penilai wajib diisi.',
            'tanggal.date_format'  => 'Format tanggal tidak sesuai (Y-m-d).',
        ];
    }
}
