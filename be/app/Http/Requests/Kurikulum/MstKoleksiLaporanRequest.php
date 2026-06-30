<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class MstKoleksiLaporanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'per_page' => ['nullable', 'integer', 'in:10,25,50,100'],
            'ID_PKL_SISWA' => ['nullable', 'integer', 'exists:pkl_siswa,ID_PKL_SISWA'],
            'KODE_TA' => ['nullable', 'integer', 'exists:ref_ta,KODE_TA'],
            'STATUS_PKL_SISWA' => ['nullable', 'string', 'max:100'],
            'keyword' => ['nullable', 'string', 'max:150'],
            'ID_PROG_KEAHLIAN' => ['nullable', 'integer', 'exists:ref_program_keahlian,ID_PROG_KEAHLIAN'],
            'sort_nilai' => ['nullable', 'string', 'in:asc,desc'],
        ];
    }

    public function messages(): array
    {
        return [
            'per_page.in' => 'Jumlah data per halaman tidak valid.',
            'ID_PKL_SISWA.exists' => 'Data PKL siswa tidak ditemukan.',
            'KODE_TA.exists' => 'Data tahun ajaran tidak ditemukan.',
        ];
    }
}
