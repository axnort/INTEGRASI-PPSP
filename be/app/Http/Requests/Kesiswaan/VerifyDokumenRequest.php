<?php

namespace App\Http\Requests\Kesiswaan;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class VerifyDokumenRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'STATUS_VERIF_DOKUMEN' => ['required', 'string', Rule::in(['TERVERIFIKASI', 'DITOLAK'])],
            'dokumen_ids' => ['nullable', 'array', 'min:1'],
            'dokumen_ids.*' => ['required', 'integer', 'exists:dokumen_calon_siswa,ID_DOKUMEN'],
        ];
    }

    public function messages(): array
    {
        return [
            'STATUS_VERIF_DOKUMEN.required' => 'Status verifikasi dokumen wajib dipilih',
            'STATUS_VERIF_DOKUMEN.string' => 'Status verifikasi dokumen harus berupa teks',
            'STATUS_VERIF_DOKUMEN.in' => 'Status verifikasi dokumen harus Terverifikasi atau Ditolak',
            'dokumen_ids.array' => 'Daftar dokumen yang diverifikasi tidak valid',
            'dokumen_ids.min' => 'Pilih minimal satu dokumen untuk diverifikasi',
            'dokumen_ids.*.required' => 'ID dokumen wajib diisi',
            'dokumen_ids.*.integer' => 'ID dokumen harus berupa angka',
            'dokumen_ids.*.exists' => 'Dokumen yang dipilih tidak ditemukan',
        ];
    }
}
