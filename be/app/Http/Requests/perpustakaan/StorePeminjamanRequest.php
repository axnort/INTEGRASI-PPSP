<?php

namespace App\Http\Requests\perpustakaan;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class StorePeminjamanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_SISWA_TETAP' => [
                'nullable',
                'required_without:NIP_KARYAWAN',
                'integer',
                'exists:mst_siswa,ID_SISWA_TETAP',
            ],
            'ID_CP_KOLEKSI' => [
                'required',
                'integer',
                'exists:cp_koleksi,ID_CP_KOLEKSI',
            ],
            'NIP_KARYAWAN' => [
                'nullable',
                'required_without:ID_SISWA_TETAP',
                'string',
                'max:20',
                'exists:mst_karyawan,NIP_KARYAWAN',
            ],
            'TGL_PINJAM' => ['required', 'date'],
            'TGL_HARUS_KEMBALI' => ['required', 'date', 'after_or_equal:TGL_PINJAM'],
            'TGL_KEMBALI' => ['nullable', 'date', 'after_or_equal:TGL_PINJAM'],
            'STATUS_PEMINJAMAN' => ['nullable', 'string', 'max:100'],
            'KONDISI_BUKU' => ['nullable', 'string', 'max:25'],
            'KETERANGAN_PEMINJAMAN' => ['nullable', 'string', 'max:255'],
            'DENDA_PEMINJAMAN' => ['nullable', 'numeric', 'min:0'],
        ];
    }

    public function messages(): array
    {
        return [
            'ID_SISWA_TETAP.required_without' => 'ID siswa atau NIP karyawan wajib diisi.',
            'ID_SISWA_TETAP.exists' => 'Data siswa tidak ditemukan.',
            'ID_CP_KOLEKSI.required' => 'Copy koleksi wajib dipilih.',
            'ID_CP_KOLEKSI.exists' => 'Copy koleksi tidak ditemukan.',
            'NIP_KARYAWAN.required_without' => 'NIP karyawan atau ID siswa wajib diisi.',
            'NIP_KARYAWAN.exists' => 'Data karyawan tidak ditemukan.',
            'TGL_PINJAM.required' => 'Tanggal pinjam wajib diisi.',
            'TGL_HARUS_KEMBALI.required' => 'Tanggal harus kembali wajib diisi.',
            'TGL_HARUS_KEMBALI.after_or_equal' => 'Tanggal harus kembali tidak boleh sebelum tanggal pinjam.',
            'TGL_KEMBALI.after_or_equal' => 'Tanggal kembali tidak boleh sebelum tanggal pinjam.',
            'DENDA_PEMINJAMAN.min' => 'Denda peminjaman tidak boleh negatif.',
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(
            ApiResponse::error('Error Validasi', 422, $validator->errors())
        );
    }
}
