<?php

namespace App\Http\Requests\perpustakaan;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class ConfirmBookingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'TGL_HARUS_KEMBALI' => ['nullable', 'date', 'after_or_equal:today'],
            'KETERANGAN_PEMINJAMAN' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'TGL_HARUS_KEMBALI.date' => 'Tanggal harus kembali tidak valid.',
            'TGL_HARUS_KEMBALI.after_or_equal' => 'Tanggal harus kembali tidak boleh sebelum hari ini.',
            'KETERANGAN_PEMINJAMAN.max' => 'Keterangan peminjaman maksimal 255 karakter.',
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(
            ApiResponse::error('Error Validasi', 422, $validator->errors())
        );
    }
}
