<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SignJurnalKaryawanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // Bisa tambah field untuk digital signature jika ada
        ];
    }

    public function messages(): array
    {
        return [];
    }
}
