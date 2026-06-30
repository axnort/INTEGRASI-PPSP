<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RejectJurnalManajemenRequest extends FormRequest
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
     */
    public function rules(): array
    {
        return [
            'catatan_validasi' => 'required|string|max:1000',
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'catatan_validasi.required' => 'Alasan penolakan tidak boleh kosong',
            'catatan_validasi.string' => 'Alasan penolakan harus berupa teks',
            'catatan_validasi.max' => 'Alasan penolakan tidak boleh lebih dari 1000 karakter',
        ];
    }
}
