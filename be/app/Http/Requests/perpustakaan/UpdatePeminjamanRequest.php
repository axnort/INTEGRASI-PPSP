<?php

namespace App\Http\Requests\perpustakaan;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class UpdatePeminjamanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'TGL_HARUS_KEMBALI' => ['sometimes', 'date'],
            'TGL_KEMBALI' => ['nullable', 'date'],
            'STATUS_PEMINJAMAN' => ['nullable', 'in:Dipinjam,Diperpanjang,Terlambat,Dikembalikan,Batal'],
            'KONDISI_BUKU' => ['nullable', 'in:Baik,Rusak,Hilang'],
            'KETERANGAN_PEMINJAMAN' => ['nullable', 'string', 'max:255'],
            'DENDA_PEMINJAMAN' => ['nullable', 'numeric', 'min:0'],
        ];
    }

    public function messages(): array
    {
        return [
            'TGL_HARUS_KEMBALI.date' => 'Tanggal harus kembali tidak valid.',
            'TGL_KEMBALI.date' => 'Tanggal kembali tidak valid.',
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
