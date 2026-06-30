<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class UpdateGuruMapelRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'NIP_KARYAWAN' => 'required|exists:mst_karyawan,NIP_KARYAWAN',
            'KODE_MAPEL' => 'required|exists:mst_mapel,KODE_MAPEL',
        ];
    }
}
