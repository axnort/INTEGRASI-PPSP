<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class UpdateMitraPklRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'NAMA_MITRA_PKL' => 'sometimes|string|max:100',
            'STATUS_MITRA_PKL' => 'sometimes|in:Pengajuan,Aktif,Tidak Relevan',
            'ALAMAT_MITRA_PKL' => 'sometimes|string',
            'NO_TELP_MITRA_PKL' => 'sometimes|string|max:20',
            'NO_MOU_PKL' => 'sometimes|string|max:50',
            'KUOTA_PKL' => 'sometimes|integer|min:0',
            'ID_SISWA_TETAP' => 'nullable|integer|exists:mst_siswa,ID_SISWA_TETAP',
        ];
    }
}
