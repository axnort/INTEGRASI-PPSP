<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class StorePresensiKaryawanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'nip_karyawan' => ['required', 'string'],
            'tgl_masuk' => ['required', 'date_format:Y-m-d'],
            'jam_masuk' => ['required', 'date_format:H:i'],
            'jam_keluar' => ['required', 'date_format:H:i'],
            'waktu_masuk' => ['required', 'date_format:Y-m-d H:i:s'],
            'waktu_keluar' => ['required', 'date_format:Y-m-d H:i:s'],
        ];
    }

    public function messages(): array
    {
        return [
            'nip_karyawan.required' => 'Wajib pilih karyawan',
            'tgl_masuk.required' => 'Tanggal masuk wajib diisi',
            'tgl_masuk.date_format' => 'Format tanggal masuk tidak valid',
            'jam_masuk.required' => 'Jam masuk wajib diisi',
            'jam_masuk.date_format' => 'Format jam masuk tidak valid',
            'jam_keluar.required' => 'Jam keluar wajib diisi',
            'jam_keluar.date_format' => 'Format jam keluar tidak valid',
        ];
    }

    protected function prepareForValidation()
    {
        // Gabung tanggal dan jam menjadi datetime
        // Pastikan jam_masuk dan jam_keluar dalam format H:i atau HH:mm
        $jamMasuk = $this->jam_masuk;
        $jamKeluar = $this->jam_keluar;
        
        // Handle jika format tidak konsisten
        if (!empty($jamMasuk) && strpos($jamMasuk, ':') !== false) {
            // Ambil hanya HH:mm bagian
            $jamMasuk = substr($jamMasuk, 0, 5);
        }
        if (!empty($jamKeluar) && strpos($jamKeluar, ':') !== false) {
            $jamKeluar = substr($jamKeluar, 0, 5);
        }
        
        $this->merge([
            'waktu_masuk' => $this->tgl_masuk . ' ' . $jamMasuk . ':00',
            'waktu_keluar' => $this->tgl_masuk . ' ' . $jamKeluar . ':00',
        ]);
    }

    // public function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error('Error Validasi', 422, $validator->errors()));
    // }
}
