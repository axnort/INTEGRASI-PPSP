<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class UpdateMstKelasRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_TINGKAT' => ['required', 'integer', 'exists:mst_tingkat,ID_TINGKAT'],
            'ID_PROG_KEAHLIAN' => ['required', 'integer', 'exists:ref_program_keahlian,ID_PROG_KEAHLIAN'],
            'KODE_KELAS' => ['required', 'string', 'max:3'],
            'KUOTA_KELAS' => ['required', 'numeric', 'min:1'],
            'NIP_KARYAWAN' => ['required', 'exists:mst_karyawan,NIP_KARYAWAN'],
            'TGL_MULAI_JABATAN' => ['nullable', 'date'],
            'TGL_SELESAI_JABATAN' => ['required', 'date'],
            'NO_SK_JABATAN' => ['required', 'string', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'ID_TINGKAT.required' => 'Tingkat wajib diisi.',
            'ID_TINGKAT.integer' => 'Tingkat tidak valid.',
            'ID_TINGKAT.exists' => 'Tingkat tidak ditemukan.',
            'ID_PROG_KEAHLIAN.required' => 'Program keahlian wajib diisi.',
            'ID_PROG_KEAHLIAN.integer' => 'Program keahlian tidak valid.',
            'ID_PROG_KEAHLIAN.exists' => 'Program keahlian tidak ditemukan.',
            'KODE_KELAS.required' => 'Kode kelas wajib diisi.',
            'KODE_KELAS.max' => 'Kode kelas maksimal 3 karakter.',
            'KUOTA_KELAS.required' => 'Kuota kelas wajib diisi.',
            'KUOTA_KELAS.numeric' => 'Kuota kelas harus berupa angka.',
            'KUOTA_KELAS.min' => 'Kuota kelas minimal 1.',
            'NIP_KARYAWAN.required' => 'Wali kelas wajib diisi.',
            'NIP_KARYAWAN.exists' => 'Wali kelas tidak ditemukan.',
            'TGL_SELESAI_JABATAN.required' => 'Tanggal selesai jabatan wajib diisi.',
            'TGL_SELESAI_JABATAN.date' => 'Tanggal selesai jabatan tidak valid.',
            'NO_SK_JABATAN.required' => 'No SK jabatan wajib diisi.',
            'NO_SK_JABATAN.max' => 'No SK jabatan maksimal 100 karakter.',
        ];
    }
}
