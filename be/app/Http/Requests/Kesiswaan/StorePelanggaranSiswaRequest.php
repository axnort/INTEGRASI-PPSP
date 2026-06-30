<?php

namespace App\Http\Requests\Kesiswaan;

use App\Models\Siswa;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePelanggaranSiswaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $rawNisn = $this->input('nisn_siswa')
            ? preg_replace('/[^0-9]/', '', $this->input('nisn_siswa'))
            : null;
        $siswaId = $this->input('ID_SISWA_TERCATAT', $this->input('id_siswa_tercatat'));

        if (!$siswaId && $rawNisn) {
            $siswaId = Siswa::query()
                ->where('NISN_SISWA', $rawNisn)
                ->whereNull('TAHUN_LULUS')
                ->value('ID_SISWA_TETAP');
        }

        $this->merge([
            'ID_SISWA_TERCATAT' => $siswaId,
            'ID_REF_PELANGGARAN' => $this->input('ID_REF_PELANGGARAN', $this->input('id_ref_pelanggaran')),
        ]);
    }

    public function rules(): array
    {
        return [
            'ID_SISWA_TERCATAT' => [
                'required',
                'integer',
                Rule::exists('mst_siswa', 'ID_SISWA_TETAP')
                    ->where(fn ($query) => $query->where('IS_DELETE', 0)->whereNull('TAHUN_LULUS')),
            ],
            'ID_REF_PELANGGARAN' => 'required|integer|exists:ref_pelanggaran,ID_REF_PELANGGARAN',
        ];
    }

    public function messages(): array
    {
        return [
            'ID_SISWA_TERCATAT.required' => 'NISN siswa wajib diisi.',
            'ID_SISWA_TERCATAT.integer' => 'Identitas siswa tidak valid.',
            'ID_SISWA_TERCATAT.exists' => 'Siswa dengan NISN tersebut tidak ditemukan dalam database.',
            'ID_REF_PELANGGARAN.required' => 'Jenis pelanggaran wajib dipilih.',
            'ID_REF_PELANGGARAN.integer' => 'Data pelanggaran tidak valid.',
            'ID_REF_PELANGGARAN.exists' => 'Jenis pelanggaran yang dipilih tidak tersedia di sistem.',
        ];
    }
}
