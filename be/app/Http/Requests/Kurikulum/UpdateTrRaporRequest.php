<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class UpdateTrRaporRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_SISWA_KELAS' => 'required|exists:siswa_kelas,ID_SISWA_KELAS',
            'KODE_MAPEL' => 'required|exists:mst_mapel,KODE_MAPEL',
            'NILAI_AKHIR_MAPEL' => 'required|numeric|min:0|max:100',
        ];
    }
}
