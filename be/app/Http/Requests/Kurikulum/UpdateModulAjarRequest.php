<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class UpdateModulAjarRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_KKTP' => 'required|array|min:1',
            'ID_KKTP.*' => 'integer|exists:mst_kriteria_ketuntasan,ID_KKTP',
            'JUDUL_MODUL' => 'required|string|max:254',
            'KEGIATAN_AWAL' => 'required|string|max:254',
            'KEGIATAN_INTI' => 'required|string|max:254',
            'KEGIATAN_PENUTUP' => 'required|string|max:254',
            'LAMPIRAN_MODUL' => 'nullable|string|max:254',
        ];
    }
}
