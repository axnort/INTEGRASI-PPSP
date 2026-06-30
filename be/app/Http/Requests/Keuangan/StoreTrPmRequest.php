<?php

namespace App\Http\Requests\Keuangan;

use App\Models\Keuangan\MstProgramKerja;
use App\Models\Keuangan\RefPm;
use App\Models\Keuangan\TrPm;
use Illuminate\Foundation\Http\FormRequest;

class StoreTrPmRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_PROGRAM_KERJA' => [
                'required',
                'integer',
                function ($attribute, $value, $fail) {
                    $progker = MstProgramKerja::find($value);
                    if (!$progker) {
                        $fail('Program kerja tidak ditemukan.');
                    }
                },
            ],
            'ID_REF_PM' => [
                'required',
                'integer',
                function ($attribute, $value, $fail) {
                    $refPm = RefPm::find($value);
                    if (!$refPm) {
                        $fail('Referensi standar/indikator PM tidak ditemukan.');
                    }
                },
            ],
            'TGL_PM' => [
                'required',
                'date',
            ],
            'DESKRIPSI_TR_PM' => [
                'required',
                'string',
                'max:100',
            ],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $idProgramKerja = $this->input('ID_PROGRAM_KERJA');
            $idRefPm = $this->input('ID_REF_PM');

            if (!$idProgramKerja || !$idRefPm) {
                return;
            }

            $exists = TrPm::where('ID_PROGRAM_KERJA', $idProgramKerja)
                ->where('ID_REF_PM', $idRefPm)
                ->exists();

            if ($exists) {
                $validator->errors()->add('ID_REF_PM', 'Referensi PM untuk program kerja ini sudah diisi.');
            }
        });
    }

    public function messages(): array
    {
        return [
            'ID_PROGRAM_KERJA.required' => 'Program kerja wajib dipilih.',
            'ID_PROGRAM_KERJA.integer'  => 'ID program kerja harus berupa angka.',
            'ID_REF_PM.required'        => 'Referensi standar/indikator mutu wajib dipilih.',
            'ID_REF_PM.integer'         => 'ID referensi PM harus berupa angka.',
            'TGL_PM.required'           => 'Tanggal evaluasi wajib diisi.',
            'TGL_PM.date'               => 'Format tanggal evaluasi tidak valid.',
            'DESKRIPSI_TR_PM.required'  => 'Deskripsi/hasil evaluasi wajib diisi.',
            'DESKRIPSI_TR_PM.string'    => 'Deskripsi evaluasi harus berupa teks.',
            'DESKRIPSI_TR_PM.max'       => 'Deskripsi evaluasi maksimal 100 karakter.',
        ];
    }
}