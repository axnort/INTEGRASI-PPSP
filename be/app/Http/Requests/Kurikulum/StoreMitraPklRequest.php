<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class StoreMitraPklRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'NAMA_MITRA_PKL' => 'required|string|max:100',
            'STATUS_MITRA_PKL' => 'required|in:Pengajuan,Aktif,Tidak Relevan',
            'ALAMAT_MITRA_PKL' => 'required|string',
            'NO_TELP_MITRA_PKL' => 'required|string|max:20',
            'NO_MOU_PKL' => 'required|string|max:50',
            'KUOTA_PKL' => 'required|integer|min:0',
            'ID_SISWA_TETAP' => 'nullable|integer|exists:mst_siswa,ID_SISWA_TETAP',
        ];
    }
}
