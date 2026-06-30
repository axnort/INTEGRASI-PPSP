<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class StoreMstProtaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_ATP' => ['required', 'integer', 'exists:mst_arah_tujuan_pembelajaran,ID_ATP'],
            'POKOK_MATERI' => ['required', 'string', 'max:100'],
            'ALOKASI_JP' => ['required', 'numeric'],
            'ALOKASI_TA' => ['required', 'string', 'max:20'],
            'NIP_VALIDATOR_PROTA' => ['nullable', 'string', 'max:20'],
            'STATUS_PROTA' => ['nullable', 'in:Menunggu Verifikasi,Terverifikasi,Revisi'],
        ];
    }

    public function messages(): array
    {
        return [
            'ID_ATP.required' => 'ATP wajib diisi.',
            'ID_ATP.exists' => 'ATP tidak ditemukan.',
            'POKOK_MATERI.required' => 'Pokok materi wajib diisi.',
            'POKOK_MATERI.max' => 'Pokok materi maksimal 100 karakter.',
            'ALOKASI_JP.required' => 'Alokasi JP wajib diisi.',
            'ALOKASI_JP.numeric' => 'Alokasi JP harus berupa angka.',
            'ALOKASI_TA.required' => 'Tahun ajaran wajib diisi.',
            'ALOKASI_TA.max' => 'Tahun ajaran maksimal 20 karakter.',
            'NIP_VALIDATOR_PROTA.max' => 'Validator maksimal 20 karakter.',
            'STATUS_PROTA.in' => 'Status pengajuan tidak valid.',
        ];
    }
}
