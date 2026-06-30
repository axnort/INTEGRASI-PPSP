<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class StoreMstArahTujuanPembelajaranRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_TUJUAN_PEMB' => 'required|integer|exists:mst_tujuan_pembelajaran,ID_TUJUAN_PEMB',
            'DESKRIPSI_ATP' => 'required|string|max:254',
            'ID_GURU_MAPEL' => 'nullable|integer|exists:guru_mapel,ID_GURU_MAPEL',
            'KODE_MAPEL' => 'nullable|string|max:50',
            'NAMA_MAPEL' => 'nullable|string|max:100',
        ];
    }
}
