<?php

namespace App\Http\Requests\Keuangan;

use App\Models\Keuangan\MstProgramKerja;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateRktRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_TA_ANGGARAN' => [
                'sometimes',
                'integer',
                Rule::exists('ref_tahun_anggaran', 'ID_TA_ANGGARAN'),
            ],
            'ID_UNIT' => [
                'sometimes',
                'integer',
                Rule::exists('mst_unit', 'ID_UNIT')->where(function ($query) {
                    $query->where(function ($q) {
                        $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                    });
                }),
            ],
            'ID_TAN' => [
                'sometimes',
                'integer',
                Rule::exists('ref_tan', 'ID_TAN'),
            ],
            'ID_MASTER_COA' => [
                'sometimes',
                'integer',
                Rule::exists('mst_coa', 'ID_MASTER_COA')->where(function ($query) {
                    $query->where(function ($q) {
                        $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                    });
                }),
            ],
            'ID_KEGIATAN' => [
                'sometimes',
                'integer',
                Rule::exists('mst_kegiatan', 'ID_KEGIATAN')->where(function ($query) {
                    $query->where(function ($q) {
                        $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                    });
                }),
            ],
            'PROGRAM_KERJA' => 'sometimes|string|max:255',
            'INDIKATOR' => 'sometimes|string|max:100',
            'SASARAN' => 'sometimes|string|max:100',
            'NIP_PENANGGUNG_JAWAB' => [
                'sometimes',
                'string',
                'max:20',
                Rule::exists('mst_karyawan', 'NIP_KARYAWAN')->where(function ($query) {
                    $query->where(function ($q) {
                        $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                    });
                }),
            ],
            'WAKTU_AWAL' => 'sometimes|date',
            'WAKTU_AKHIR' => 'sometimes|date',
            'TOTAL_PROGKER' => 'sometimes|numeric|min:0',
            'KELUARAN_PROGKER' => 'sometimes|string|max:100',
        ];
    }

    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            $rkt = MstProgramKerja::find($this->route('id'));

            if (!$rkt) {
                return;
            }

            $waktuAwal = $this->input('WAKTU_AWAL', $rkt->WAKTU_AWAL);
            $waktuAkhir = $this->input('WAKTU_AKHIR', $rkt->WAKTU_AKHIR);

            if ($waktuAwal && $waktuAkhir && strtotime($waktuAkhir) < strtotime($waktuAwal)) {
                $validator->errors()->add('WAKTU_AKHIR', 'Waktu akhir harus sama atau setelah waktu awal.');
            }
        });
    }

    public function messages(): array
    {
        return [
            'PROGRAM_KERJA.max' => 'Program kerja maksimal 255 karakter.',
            'INDIKATOR.max' => 'Indikator maksimal 100 karakter.',
            'SASARAN.max' => 'Sasaran maksimal 100 karakter.',
            'NIP_PENANGGUNG_JAWAB.max' => 'NIP penanggung jawab maksimal 20 karakter.',
            'KELUARAN_PROGKER.max' => 'Keluaran maksimal 100 karakter.',
            'TOTAL_PROGKER.min' => 'Anggaran tidak boleh kurang dari 0.',
        ];
    }
}
