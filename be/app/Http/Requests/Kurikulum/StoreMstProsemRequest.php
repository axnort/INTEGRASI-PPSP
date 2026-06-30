<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class StoreMstProsemRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_PROTA' => ['required', 'integer', 'exists:mst_prota,ID_PROTA'],
            'SEMESTER' => ['required', 'string', 'max:100'],
            'ALOKASI_SEMESTER' => ['required', 'string', 'max:10'],
            'ALOKASI_BULAN' => ['nullable', 'string', 'max:100'],
            'ALOKASI_MINGGU' => ['nullable', 'integer'],
            'jadwal_prosem' => ['nullable', 'array'],
            'jadwal_prosem.*.ALOKASI_BULAN' => ['required_with:jadwal_prosem', 'string', 'max:100'],
            'jadwal_prosem.*.ALOKASI_MINGGU' => ['required_with:jadwal_prosem', 'integer'],
            'NIP_VALIDATOR_PROSEM' => ['nullable', 'string', 'max:20'],
            'STATUS_PROSEM' => ['nullable', 'in:Menunggu Verifikasi,Terverifikasi,Revisi'],
        ];
    }

    public function messages(): array
    {
        return [
            'ID_PROTA.required' => 'Prota wajib diisi.',
            'ID_PROTA.exists' => 'Prota tidak ditemukan.',
            'SEMESTER.required' => 'Semester wajib diisi.',
            'SEMESTER.max' => 'Semester maksimal 100 karakter.',
            'ALOKASI_SEMESTER.required' => 'Alokasi semester wajib diisi.',
            'ALOKASI_SEMESTER.max' => 'Alokasi semester maksimal 10 karakter.',
            'ALOKASI_BULAN.max' => 'Alokasi bulan maksimal 100 karakter.',
            'ALOKASI_MINGGU.integer' => 'Alokasi minggu harus berupa angka.',
            'jadwal_prosem.*.ALOKASI_BULAN.required_with' => 'Alokasi bulan wajib diisi jika jadwal diisi.',
            'jadwal_prosem.*.ALOKASI_MINGGU.required_with' => 'Alokasi minggu wajib diisi jika jadwal diisi.',
            'NIP_VALIDATOR_PROSEM.max' => 'Validator maksimal 20 karakter.',
            'STATUS_PROSEM.in' => 'Status pengajuan tidak valid.',
        ];
    }
}
