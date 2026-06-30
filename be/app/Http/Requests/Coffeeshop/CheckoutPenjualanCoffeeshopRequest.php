<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class CheckoutPenjualanCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'session_token' => ['required', 'string'],
            'NAMA_PEMBELI' => ['nullable', 'string', 'max:25'],
            'JENIS_PENJUALAN' => ['nullable', 'string', 'max:100'],
            'METODE_BAYAR' => ['nullable', 'string', 'max:100'],
            'ALAMAT_PEMBELI' => ['nullable', 'string', 'max:100'],
            'DP_PENJUALAN' => ['nullable', 'numeric', 'min:0'],
            'BUKTI_DP' => ['nullable', 'string', 'max:255'],
            'BUKTI_LUNAS' => ['nullable', 'string', 'max:255'],
            'TGL_PEMESANAN' => ['nullable', 'date_format:Y-m-d'],
            'PROMO_ID' => ['nullable', 'integer'],
            'PROMO_JENIS' => ['nullable', 'string', 'in:bundling,diskon'],
        ];
    }

    public function attributes(): array
    {
        return [
            'session_token'  => 'sesi pelanggan',
            'NAMA_PEMBELI'   => 'nama pelanggan',
            'JENIS_PENJUALAN' => 'jenis pesanan',
            'METODE_BAYAR'   => 'metode pembayaran',
            'ALAMAT_PEMBELI' => 'alamat pengiriman',
            'DP_PENJUALAN'   => 'uang muka (DP)',
            'BUKTI_DP'       => 'bukti pembayaran DP',
            'BUKTI_LUNAS'    => 'bukti pembayaran lunas',
            'TGL_PEMESANAN'  => 'tanggal pesanan',
            'PROMO_ID'       => 'promo',
            'PROMO_JENIS'    => 'jenis promo',
        ];
    }

    public function messages(): array
    {
        return [
            'session_token.required' => 'Sesi pelanggan tidak ditemukan. Silakan scan ulang QR.',
            'NAMA_PEMBELI.max'       => 'Nama pelanggan maksimal 25 karakter.',
            'ALAMAT_PEMBELI.max'     => 'Alamat pengiriman maksimal 100 karakter.',
            'JENIS_PENJUALAN.max'    => 'Jenis pesanan tidak valid.',
            'METODE_BAYAR.max'       => 'Metode pembayaran tidak valid.',
            'DP_PENJUALAN.numeric'   => 'Uang muka (DP) harus berupa angka.',
            'DP_PENJUALAN.min'       => 'Uang muka (DP) tidak boleh kurang dari 0.',
            'TGL_PEMESANAN.date_format' => 'Format tanggal pesanan tidak valid (gunakan format YYYY-MM-DD).',
            'PROMO_JENIS.in'         => 'Jenis promo tidak valid.',
        ];
    }
}
