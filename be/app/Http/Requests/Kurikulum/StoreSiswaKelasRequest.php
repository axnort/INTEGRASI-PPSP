<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class StoreSiswaKelasRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_SISWA_TETAP' => 'required|integer|exists:mst_siswa,ID_SISWA_TETAP',
            'ID_KELAS' => 'nullable|integer|exists:mst_kelas,ID_KELAS',
        ];
    }
}
