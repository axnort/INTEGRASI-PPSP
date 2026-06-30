<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RejectJurnalKaryawanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'catatan_validasi' => 'required|string|max:1000',
        ];
    }

    public function messages(): array
    {
        return [
            'catatan_validasi.required' => 'Alasan penolakan tidak boleh kosong',
            'catatan_validasi.string' => 'Alasan penolakan harus berupa teks',
            'catatan_validasi.max' => 'Alasan penolakan tidak boleh lebih dari 1000 karakter',
        ];
    }
}
