<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Foundation\Http\FormRequest;

class UpdateTarifRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_JENIS_TARIF' => 'sometimes|required|integer|exists:ref_jenis_tarif,ID_JENIS_TARIF',
            'ID_TA_ANGGARAN' => 'sometimes|required|integer|exists:ref_tahun_anggaran,ID_TA_ANGGARAN',
            'NOMINAL'        => 'sometimes|required|numeric|min:0',
            'DESKRIPSI_TARIF' => 'nullable|string|max:100',
            'TGL_PENETAPAN'  => 'sometimes|required|date',
        ];
    }

    public function messages(): array
    {
        return [
            'ID_JENIS_TARIF.required' => 'Jenis tarif wajib dipilih.',
            'ID_JENIS_TARIF.exists'   => 'Jenis tarif tidak ditemukan.',
            'ID_TA_ANGGARAN.required' => 'Tahun anggaran wajib dipilih.',
            'ID_TA_ANGGARAN.exists'   => 'Tahun anggaran tidak ditemukan.',
            'NOMINAL.required'        => 'Nominal wajib diisi.',
            'NOMINAL.numeric'         => 'Nominal harus berupa angka.',
            'NOMINAL.min'             => 'Nominal tidak boleh negatif.',
            'DESKRIPSI_TARIF.max'     => 'Deskripsi tarif maksimal 100 karakter.',
            'TGL_PENETAPAN.required'  => 'Tanggal penetapan wajib diisi.',
            'TGL_PENETAPAN.date'      => 'Tanggal penetapan tidak valid.',
        ];
    }
}
