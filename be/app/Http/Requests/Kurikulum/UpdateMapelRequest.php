<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class UpdateMapelRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_TINGKAT' => ['required', 'integer', 'exists:mst_tingkat,ID_TINGKAT'],
            'ID_KURIKULUM' => ['required', 'integer', 'exists:mst_kurikulum,ID_KURIKULUM'],
            'ID_PROG_KEAHLIAN' => ['required', 'integer', 'exists:ref_program_keahlian,ID_PROG_KEAHLIAN'],
            'ID_KONSENTRASI_KEAHLIAN' => ['required', 'integer', 'exists:ref_konsentrasi_keahlian,ID_KONSENTRASI_KEAHLIAN'],
            'KATEGORI_KEJURUAN' => ['required', 'in:Umum,Kejuruan'],
            'NAMA_MAPEL' => ['required', 'string', 'max:25'],
            'JP' => ['required', 'numeric', 'min:1'],
            'TOTAL_JP' => ['required', 'numeric', 'min:1', 'gte:JP'],
            'FASE' => ['required', 'in:E,F'],
            'KODE_TA' => ['required', 'integer', 'exists:ref_ta,KODE_TA'],
        ];
    }

    public function messages(): array
    {
        return [
            'ID_TINGKAT.required' => 'Tingkat wajib diisi.',
            'ID_KURIKULUM.required' => 'Kurikulum wajib diisi.',
            'ID_PROG_KEAHLIAN.required' => 'Program keahlian wajib diisi.',
            'ID_KONSENTRASI_KEAHLIAN.required' => 'Konsentrasi keahlian wajib diisi.',
            'KATEGORI_KEJURUAN.required' => 'Kategori kejuruan wajib diisi.',
            'NAMA_MAPEL.required' => 'Nama mapel wajib diisi.',
            'JP.required' => 'JP wajib diisi.',
            'TOTAL_JP.required' => 'Total JP wajib diisi.',
            'FASE.required' => 'Fase wajib diisi.',
            'KODE_TA.required' => 'Tahun ajaran wajib diisi.',
            'TOTAL_JP.gte' => 'Total JP harus lebih besar atau sama dengan JP.',
        ];
    }
}
