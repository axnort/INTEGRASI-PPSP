<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class UpdateMstTujuanPembelajaranRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_CAP_PEMB' => 'required|exists:mst_capaian_pembelajaran,ID_CAP_PEMB',
            'DESKRIPSI_TUJUAN_PEMB' => 'required|string|max:254',
        ];
    }
}
