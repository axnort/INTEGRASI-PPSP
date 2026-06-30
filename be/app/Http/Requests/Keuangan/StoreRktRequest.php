<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRktRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_TA_ANGGARAN' => [
                'required',
                'integer',
                Rule::exists('ref_tahun_anggaran', 'ID_TA_ANGGARAN'),
            ],
            'ID_UNIT' => [
                'required',
                'integer',
                Rule::exists('mst_unit', 'ID_UNIT')->where(function ($query) {
                    $query->where(function ($q) {
                        $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                    });
                }),
            ],
            'ID_TAN' => [
                'required',
                'integer',
                Rule::exists('ref_tan', 'ID_TAN'),
            ],
            'ID_MASTER_COA' => [
                'required',
                'integer',
                Rule::exists('mst_coa', 'ID_MASTER_COA')->where(function ($query) {
                    $query->where(function ($q) {
                        $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                    });
                }),
            ],
            'ID_KEGIATAN' => [
                'required',
                'integer',
                Rule::exists('mst_kegiatan', 'ID_KEGIATAN')->where(function ($query) {
                    $query->where(function ($q) {
                        $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                    });
                }),
            ],
            'PROGRAM_KERJA' => 'required|string|max:255',
            'INDIKATOR' => 'required|string|max:100',
            'SASARAN' => 'required|string|max:100',
            'NIP_PENANGGUNG_JAWAB' => [
                'required',
                'string',
                'max:20',
                Rule::exists('mst_karyawan', 'NIP_KARYAWAN')->where(function ($query) {
                    $query->where(function ($q) {
                        $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                    });
                }),
            ],
            'WAKTU_AWAL' => 'required|date',
            'WAKTU_AKHIR' => 'required|date|after_or_equal:WAKTU_AWAL',
            'TOTAL_PROGKER' => 'required|numeric|min:0',
            'KELUARAN_PROGKER' => 'required|string|max:100',
        ];
    }

    public function messages(): array
    {
        return [
            'ID_TA_ANGGARAN.required' => 'Tahun anggaran wajib dipilih.',
            'ID_UNIT.required' => 'Unit wajib dipilih.',
            'ID_TAN.required' => 'Tahun ajaran wajib dipilih.',
            'ID_MASTER_COA.required' => 'COA wajib dipilih.',
            'ID_KEGIATAN.required' => 'Kegiatan wajib dipilih.',
            'PROGRAM_KERJA.required' => 'Program kerja wajib diisi.',
            'INDIKATOR.required' => 'Indikator wajib diisi.',
            'SASARAN.required' => 'Sasaran wajib diisi.',
            'NIP_PENANGGUNG_JAWAB.required' => 'Penanggung jawab wajib dipilih.',
            'INDIKATOR.max' => 'Indikator maksimal 100 karakter.',
            'SASARAN.max' => 'Sasaran maksimal 100 karakter.',
            'NIP_PENANGGUNG_JAWAB.max' => 'NIP penanggung jawab maksimal 20 karakter.',
            'WAKTU_AWAL.required' => 'Waktu awal wajib diisi.',
            'WAKTU_AKHIR.required' => 'Waktu akhir wajib diisi.',
            'WAKTU_AKHIR.after_or_equal' => 'Waktu akhir harus sama atau setelah waktu awal.',
            'TOTAL_PROGKER.required' => 'Anggaran wajib diisi.',
            'KELUARAN_PROGKER.required' => 'Keluaran wajib diisi.',
            'KELUARAN_PROGKER.max' => 'Keluaran maksimal 100 karakter.',
        ];
    }
}
