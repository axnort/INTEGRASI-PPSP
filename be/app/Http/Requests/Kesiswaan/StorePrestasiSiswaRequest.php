<?php

namespace App\Http\Requests\Kesiswaan;

use App\Models\Siswa;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePrestasiSiswaRequest extends FormRequest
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
            'ID_REF_PRESTASI' => $this->input('ID_REF_PRESTASI', $this->input('id_ref_prestasi')),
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
            'ID_REF_PRESTASI' => 'required|integer|exists:ref_prestasi,ID_REF_PRESTASI',
        ];
    }

    public function messages(): array
    {
        return [
            'ID_SISWA_TERCATAT.required' => 'NISN siswa wajib diisi.',
            'ID_SISWA_TERCATAT.integer' => 'Data siswa tidak valid.',
            'ID_SISWA_TERCATAT.exists' => 'Siswa dengan NISN tersebut tidak ditemukan.',
            'ID_REF_PRESTASI.required' => 'Jenis prestasi wajib dipilih.',
            'ID_REF_PRESTASI.integer' => 'Data prestasi tidak valid.',
            'ID_REF_PRESTASI.exists' => 'Jenis prestasi yang dipilih tidak terdaftar di sistem.',
        ];
    }
}
