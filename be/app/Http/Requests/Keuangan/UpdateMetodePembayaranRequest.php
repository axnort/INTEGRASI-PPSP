<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Foundation\Http\FormRequest;

class UpdateMetodePembayaranRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'DESKRIPSI_METODE_PEMBAYARAN' => 'required|string|max:100|unique:ref_metode_pembayaran,DESKRIPSI_METODE_PEMBAYARAN,' . $this->route('id') . ',ID_METODE_PEMBAYARAN',
        ];
    }

    public function messages(): array
    {
        return [
            'DESKRIPSI_METODE_PEMBAYARAN.required' => 'Deskripsi metode pembayaran wajib diisi.',
            'DESKRIPSI_METODE_PEMBAYARAN.string' => 'Deskripsi harus berupa teks.',
            'DESKRIPSI_METODE_PEMBAYARAN.max' => 'Deskripsi maksimal 100 karakter.',
            'DESKRIPSI_METODE_PEMBAYARAN.unique' => 'Metode pembayaran ini sudah ada.',
        ];
    }
}
