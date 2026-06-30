<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class UpdateMstKurikulumRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'NAMA_KURIKULUM' => ['sometimes', 'string', 'max:100'],
            'NO_SK_PENETAPAN' => ['sometimes', 'string', 'max:100'],
            'STATUS_KURIKULUM' => ['sometimes', 'in:Menunggu Verifikasi,Tidak Aktif,Tidak aktif,Aktif,Ditolak,Terverifikasi'],
        ];
    }

    public function messages(): array
    {
        return [
            'NAMA_KURIKULUM.max' => 'Nama kurikulum maksimal 100 karakter.',
            'NO_SK_PENETAPAN.max' => 'No SK penetapan maksimal 100 karakter.',
            'STATUS_KURIKULUM.in' => 'Status kurikulum tidak valid.',
        ];
    }
}
