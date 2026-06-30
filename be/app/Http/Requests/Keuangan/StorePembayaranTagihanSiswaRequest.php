<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Foundation\Http\FormRequest;

class StorePembayaranTagihanSiswaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_METODE_PEMBAYARAN' => 'required|integer|exists:ref_metode_pembayaran,ID_METODE_PEMBAYARAN',
            'TGL_BAYAR' => 'required|date',
            'JUMLAH_BAYAR' => 'required|numeric|min:0.01',
            'LINK_BUKTI_BAYAR' => 'required|file|mimes:jpg,jpeg,png,pdf|max:5120',
        ];
    }

    public function messages(): array
    {
        return [
            'ID_METODE_PEMBAYARAN.required' => 'Metode pembayaran wajib dipilih.',
            'ID_METODE_PEMBAYARAN.integer' => 'Metode pembayaran tidak valid.',
            'ID_METODE_PEMBAYARAN.exists' => 'Metode pembayaran tidak ditemukan.',
            'TGL_BAYAR.required' => 'Tanggal bayar wajib diisi.',
            'TGL_BAYAR.date' => 'Tanggal bayar harus berupa format tanggal yang valid.',
            'JUMLAH_BAYAR.required' => 'Jumlah bayar wajib diisi.',
            'JUMLAH_BAYAR.numeric' => 'Jumlah bayar harus berupa angka.',
            'JUMLAH_BAYAR.min' => 'Jumlah bayar minimal 0.01.',
            'LINK_BUKTI_BAYAR.required' => 'Bukti bayar wajib diunggah.',
            'LINK_BUKTI_BAYAR.file' => 'Bukti bayar harus berupa file.',
            'LINK_BUKTI_BAYAR.mimes' => 'Bukti bayar harus berformat jpg, jpeg, png, atau pdf.',
            'LINK_BUKTI_BAYAR.max' => 'Ukuran bukti bayar maksimal 5 MB.',
        ];
    }
}
