<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class StoreMstKurikulumRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'NAMA_KURIKULUM' => ['required', 'string', 'max:100'],
            'NO_SK_PENETAPAN' => ['required', 'string', 'max:100'],
            'STATUS_KURIKULUM' => ['sometimes', 'nullable', 'in:Menunggu Verifikasi,Tidak Aktif,Tidak aktif,Aktif,Ditolak,Terverifikasi'],
        ];
    }

    public function messages(): array
    {
        return [
            'NAMA_KURIKULUM.required' => 'Nama kurikulum wajib diisi.',
            'NAMA_KURIKULUM.max' => 'Nama kurikulum maksimal 100 karakter.',
            'NO_SK_PENETAPAN.required' => 'No SK penetapan wajib diisi.',
            'NO_SK_PENETAPAN.max' => 'No SK penetapan maksimal 100 karakter.',
            'STATUS_KURIKULUM.required' => 'Status kurikulum wajib diisi.',
            'STATUS_KURIKULUM.in' => 'Status kurikulum tidak valid.',
        ];
    }
}
