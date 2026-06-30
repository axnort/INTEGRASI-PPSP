<?php

namespace App\Http\Requests\Kesiswaan;

use App\Models\Siswa;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSuratPeringatanSiswaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $nextValues = [];

        if ($this->has('KODE_TA') || $this->has('kode_ta')) {
            $nextValues['KODE_TA'] = $this->input('KODE_TA', $this->input('kode_ta'));
        }

        if ($this->has('ID_SISWA_TETAP') || $this->has('id_siswa_tetap')) {
            $nextValues['ID_SISWA_TETAP'] = $this->input('ID_SISWA_TETAP', $this->input('id_siswa_tetap'));
        }

        if ($this->has('NISN_SISWA') || $this->has('nisn_siswa')) {
            $nisnSiswa = $this->input('NISN_SISWA', $this->input('nisn_siswa'));
            $siswaId = null;

            if (trim((string) $nisnSiswa) !== '') {
                $siswaId = Siswa::query()
                    ->where('NISN_SISWA', $nisnSiswa)
                    ->whereNull('TAHUN_LULUS')
                    ->value('ID_SISWA_TETAP') ?: 0;
            }

            $nextValues['ID_SISWA_TETAP'] = $siswaId;
        }

        if ($this->has('NOMOR_SURAT') || $this->has('nomor_surat')) {
            $nextValues['NOMOR_SURAT'] = $this->input('NOMOR_SURAT', $this->input('nomor_surat'));
        }

        if ($this->has('TINGKAT_SURAT') || $this->has('tingkat_surat')) {
            $nextValues['TINGKAT_SURAT'] = $this->input('TINGKAT_SURAT', $this->input('tingkat_surat'));
        }

        if ($this->has('STATUS_SURAT') || $this->has('status_surat')) {
            $nextValues['STATUS_SURAT'] = $this->input('STATUS_SURAT', $this->input('status_surat'));
        }

        if ($this->has('TGL_SURAT_TERBIT') || $this->has('TANGGAL_SURAT') || $this->has('tanggal_surat')) {
            $nextValues['TGL_SURAT_TERBIT'] = $this->input(
                'TGL_SURAT_TERBIT',
                $this->input('TANGGAL_SURAT', $this->input('tanggal_surat')),
            );
        }

        $this->merge($nextValues);
    }

    public function rules(): array
    {
        return [
            'KODE_TA' => ['sometimes', 'required', 'integer', 'exists:ref_ta,KODE_TA'],
            'ID_SISWA_TETAP' => [
                'sometimes',
                'required',
                'integer',
                Rule::exists('mst_siswa', 'ID_SISWA_TETAP')
                    ->where(fn ($query) => $query->where('IS_DELETE', 0)->whereNull('TAHUN_LULUS')),
            ],
            'NOMOR_SURAT' => [
                'sometimes',
                'required',
                'string',
                'max:100',
                Rule::unique('tr_surat_peringatan', 'NOMOR_SURAT')
                    ->ignore($this->route('id'), 'ID_SURAT_PERINGATAN'),
            ],
            'TINGKAT_SURAT' => ['sometimes', 'required', 'string', 'max:10'],
            'STATUS_SURAT' => [
                'sometimes',
                'nullable',
                'string',
                'max:100',
                Rule::in(['DRAFT', 'BELUM CETAK', 'BERHASIL CETAK']),
            ],
            'TGL_SURAT_TERBIT' => ['sometimes', 'nullable', 'date'],
        ];
    }

    public function messages(): array
    {
        return [
            'KODE_TA.required' => 'Tahun ajaran wajib diisi',
            'KODE_TA.integer' => 'Tahun ajaran tidak valid',
            'KODE_TA.exists' => 'Tahun ajaran tidak ditemukan',
            'ID_SISWA_TETAP.required' => 'NISN siswa wajib diisi',
            'ID_SISWA_TETAP.integer' => 'NISN siswa tidak valid',
            'ID_SISWA_TETAP.exists' => 'Siswa dengan NISN tersebut tidak ditemukan',
            'NOMOR_SURAT.required' => 'Nomor surat wajib diisi',
            'NOMOR_SURAT.string' => 'Nomor surat harus berupa teks',
            'NOMOR_SURAT.max' => 'Nomor surat maksimal 100 karakter',
            'NOMOR_SURAT.unique' => 'Nomor surat sudah digunakan',
            'TINGKAT_SURAT.required' => 'Tingkat surat wajib diisi',
            'TINGKAT_SURAT.string' => 'Tingkat surat harus berupa teks',
            'TINGKAT_SURAT.max' => 'Tingkat surat maksimal 10 karakter',
            'STATUS_SURAT.string' => 'Status surat harus berupa teks',
            'STATUS_SURAT.max' => 'Status surat maksimal 100 karakter',
            'STATUS_SURAT.in' => 'Status surat harus bernilai DRAFT, BELUM CETAK, atau BERHASIL CETAK',
            'TGL_SURAT_TERBIT.date' => 'Tanggal surat tidak valid',
        ];
    }

    public function attributes(): array
    {
        return [
            'KODE_TA' => 'tahun ajaran',
            'ID_SISWA_TETAP' => 'siswa',
            'NOMOR_SURAT' => 'nomor surat',
            'TINGKAT_SURAT' => 'tingkat surat',
            'STATUS_SURAT' => 'status surat',
            'TGL_SURAT_TERBIT' => 'tanggal surat',
        ];
    }
}
