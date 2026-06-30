<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class UpdateMstProtaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_ATP' => ['sometimes', 'integer', 'exists:mst_arah_tujuan_pembelajaran,ID_ATP'],
            'POKOK_MATERI' => ['sometimes', 'string', 'max:100'],
            'ALOKASI_JP' => ['sometimes', 'numeric'],
            'ALOKASI_TA' => ['sometimes', 'string', 'max:20'],
            'NIP_VALIDATOR_PROTA' => ['nullable', 'string', 'max:20'],
            'STATUS_PROTA' => ['nullable', 'in:Menunggu Verifikasi,Terverifikasi,Revisi'],
        ];
    }

    public function messages(): array
    {
        return [
            'ID_ATP.exists' => 'ATP tidak ditemukan.',
            'POKOK_MATERI.max' => 'Pokok materi maksimal 100 karakter.',
            'ALOKASI_JP.numeric' => 'Alokasi JP harus berupa angka.',
            'ALOKASI_TA.max' => 'Tahun ajaran maksimal 20 karakter.',
            'NIP_VALIDATOR_PROTA.max' => 'Validator maksimal 20 karakter.',
            'STATUS_PROTA.in' => 'Status pengajuan tidak valid.',
        ];
    }
}
