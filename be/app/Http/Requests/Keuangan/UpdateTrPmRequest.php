<?php

namespace App\Http\Requests\Keuangan;

use App\Models\Keuangan\MstProgramKerja;
use App\Models\Keuangan\RefPm;
use App\Models\Keuangan\TrPm;
use Illuminate\Foundation\Http\FormRequest;

class UpdateTrPmRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_PROGRAM_KERJA' => [
                'sometimes',
                'required',
                'integer',
                function ($attribute, $value, $fail) {
                    if (!MstProgramKerja::find($value)) {
                        $fail('Program kerja tidak ditemukan.');
                    }
                },
            ],
            'ID_REF_PM' => [
                'sometimes',
                'required',
                'integer',
                function ($attribute, $value, $fail) {
                    if (!RefPm::find($value)) {
                        $fail('Referensi standar/indikator PM tidak ditemukan.');
                    }
                },
            ],
            'TGL_PM' => [
                'sometimes',
                'required',
                'date',
            ],
            'DESKRIPSI_TR_PM' => [
                'sometimes',
                'required',
                'string',
                'max:100',
            ],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $fields = ['ID_PROGRAM_KERJA', 'ID_REF_PM', 'TGL_PM', 'DESKRIPSI_TR_PM'];
            $hasAny = collect($fields)->contains(fn ($f) => $this->has($f));

            if (!$hasAny) {
                $validator->errors()->add(
                    'general',
                    'Minimal satu field harus diisi untuk melakukan perubahan.'
                );

                return;
            }

            $currentId = $this->route('id') ?? $this->route('evaluasi_rkt');
            $currentTrPm = $currentId ? TrPm::find($currentId) : null;

            if (!$currentTrPm) {
                return;
            }

            $idProgramKerja = $this->input('ID_PROGRAM_KERJA', $currentTrPm->ID_PROGRAM_KERJA);
            $idRefPm = $this->input('ID_REF_PM', $currentTrPm->ID_REF_PM);

            if (!$idProgramKerja || !$idRefPm) {
                return;
            }

            $exists = TrPm::where('ID_PM', '!=', $currentTrPm->ID_PM)
                ->where('ID_PROGRAM_KERJA', $idProgramKerja)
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