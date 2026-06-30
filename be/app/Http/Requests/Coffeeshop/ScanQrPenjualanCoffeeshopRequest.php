<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class ScanQrPenjualanCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'NAMA_PEMBELI' => ['nullable', 'string', 'max:25'],
            'JENIS_PENJUALAN' => ['nullable', 'string', 'max:100'],
            'METODE_BAYAR' => ['nullable', 'string', 'max:100'],
            'ALAMAT_PEMBELI' => ['nullable', 'string', 'max:100'],
        ];
    }

    public function attributes(): array
    {
        return [
            'NAMA_PEMBELI'    => 'nama pelanggan',
            'JENIS_PENJUALAN' => 'jenis pesanan',
            'METODE_BAYAR'    => 'metode pembayaran',
            'ALAMAT_PEMBELI'  => 'alamat pengiriman',
        ];
    }

    public function messages(): array
    {
        return [
            'NAMA_PEMBELI.max'    => 'Nama pelanggan maksimal 25 karakter.',
            'ALAMAT_PEMBELI.max'  => 'Alamat pengiriman maksimal 100 karakter.',
            'JENIS_PENJUALAN.max' => 'Jenis pesanan tidak valid.',
            'METODE_BAYAR.max'    => 'Metode pembayaran tidak valid.',
        ];
    }
}
