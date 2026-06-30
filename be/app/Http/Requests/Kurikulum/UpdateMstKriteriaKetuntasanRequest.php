<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class UpdateMstKriteriaKetuntasanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_ATP' => ['sometimes', 'integer', 'exists:mst_arah_tujuan_pembelajaran,ID_ATP'],
            'ID_MODUL_AJAR' => ['sometimes', 'nullable', 'integer', 'exists:modul_ajar,ID_MODUL_AJAR'],
            'BATAS_BAWAH' => ['sometimes', 'numeric', 'min:0', 'max:100'],
            'BATAS_ATAS' => ['sometimes', 'numeric', 'min:0', 'max:100', 'gte:BATAS_BAWAH'],
            'DESKRIPSI_INTERVAL' => ['sometimes', 'string', 'max:255'],
            'JUDUL_KKTP' => ['sometimes', 'string', 'max:255'],
            'STATUS_KKTP' => ['sometimes', 'string', 'max:20', 'in:Menunggu Verifikasi,Terverifikasi,Revisi'],
        ];
    }

    public function messages(): array
    {
        return [
            'ID_ATP.exists' => 'ATP tidak ditemukan.',
            'ID_MODUL_AJAR.exists' => 'Modul ajar tidak ditemukan.',
            'BATAS_BAWAH.min' => 'Batas bawah minimal 0.',
            'BATAS_BAWAH.max' => 'Batas bawah maksimal 100.',
            'BATAS_ATAS.min' => 'Batas atas minimal 0.',
            'BATAS_ATAS.max' => 'Batas atas maksimal 100.',
            'BATAS_ATAS.gte' => 'Batas atas harus lebih besar atau sama dengan batas bawah.',
            'DESKRIPSI_INTERVAL.max' => 'Deskripsi interval maksimal 255 karakter.',
            'JUDUL_KKTP.max' => 'Judul KKTP maksimal 255 karakter.',
            'STATUS_KKTP.in' => 'Status pengajuan tidak valid.',
        ];
    }
}
