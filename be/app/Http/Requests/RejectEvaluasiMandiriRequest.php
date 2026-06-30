<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RejectEvaluasiMandiriRequest extends FormRequest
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
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array|string>
     */
    public function rules(): array
    {
        return [
            'catatan_validasi' => 'required|string|max:1000',
        ];
    }

    /**
     * Get the error messages for the defined validation rules.
     */
    public function messages(): array
    {
        return [
            'catatan_validasi.required' => 'Alasan penolakan wajib diisi',
            'catatan_validasi.string' => 'Alasan penolakan harus berupa teks',
            'catatan_validasi.max' => 'Alasan penolakan maksimal 1000 karakter',
        ];
    }
}
