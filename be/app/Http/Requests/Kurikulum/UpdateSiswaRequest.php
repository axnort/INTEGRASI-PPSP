<?php

namespace App\Http\Requests\Kurikulum;

use App\Models\Kurikulum\Siswa;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSiswaRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $data = [];

        if ($this->filled('KODE_CALON_SISWA')) {
            $data['KODE_CALON_SISWA'] = trim((string) $this->KODE_CALON_SISWA);
        }
        if ($this->filled('NISN_SISWA')) {
            $data['NISN_SISWA'] = preg_replace('/[^0-9]/', '', (string) $this->NISN_SISWA);
        }
        if ($this->filled('NAMA_SISWA_TETAP')) {
            $data['NAMA_SISWA_TETAP'] = strip_tags(trim((string) $this->NAMA_SISWA_TETAP));
        }
        if ($this->filled('TEMPAT_LAHIR_SISWA')) {
            $data['TEMPAT_LAHIR_SISWA'] = strip_tags(trim((string) $this->TEMPAT_LAHIR_SISWA));
        }
        if ($this->filled('GENDER_SISWA')) {
            $data['GENDER_SISWA'] = trim((string) $this->GENDER_SISWA);
        }
        if ($this->filled('GOLDAR_SISWA')) {
            $data['GOLDAR_SISWA'] = trim((string) $this->GOLDAR_SISWA);
        }
        if ($this->filled('NO_HP_SISWA')) {
            $data['NO_HP_SISWA'] = preg_replace('/[^0-9]/', '', (string) $this->NO_HP_SISWA);
        }
        if ($this->filled('EMAIL_SISWA')) {
            $data['EMAIL_SISWA'] = strtolower(trim((string) $this->EMAIL_SISWA));
        }
        if ($this->filled('ALAMAT_JALAN_SISWA')) {
            $data['ALAMAT_JALAN_SISWA'] = strip_tags(trim((string) $this->ALAMAT_JALAN_SISWA));
        }
        if ($this->filled('RT_SISWA')) {
            $data['RT_SISWA'] = str_pad(preg_replace('/[^0-9]/', '', (string) $this->RT_SISWA), 3, '0', STR_PAD_LEFT);
        }
        if ($this->filled('RW_SISWA')) {
            $data['RW_SISWA'] = str_pad(preg_replace('/[^0-9]/', '', (string) $this->RW_SISWA), 3, '0', STR_PAD_LEFT);
        }
        if ($this->filled('KELURAHAN_SISWA')) {
            $data['KELURAHAN_SISWA'] = strip_tags(trim((string) $this->KELURAHAN_SISWA));
        }
        if ($this->filled('KECAMATAN_SISWA')) {
            $data['KECAMATAN_SISWA'] = strip_tags(trim((string) $this->KECAMATAN_SISWA));
        }
        if ($this->filled('KOTA_KAB_SISWA')) {
            $data['KOTA_KAB_SISWA'] = strip_tags(trim((string) $this->KOTA_KAB_SISWA));
        }
        if ($this->filled('PROVINSI_SISWA')) {
            $data['PROVINSI_SISWA'] = strip_tags(trim((string) $this->PROVINSI_SISWA));
        }
        if ($this->filled('KODE_POS_SISWA')) {
            $data['KODE_POS_SISWA'] = preg_replace('/[^0-9]/', '', (string) $this->KODE_POS_SISWA);
        }
        if ($this->filled('NIK_SISWA')) {
            $data['NIK_SISWA'] = preg_replace('/[^0-9]/', '', (string) $this->NIK_SISWA);
        }
        if ($this->filled('NAMA_AYAH_SISWA')) {
            $data['NAMA_AYAH_SISWA'] = strip_tags(trim((string) $this->NAMA_AYAH_SISWA));
        }
        if ($this->filled('NAMA_IBU_SISWA')) {
            $data['NAMA_IBU_SISWA'] = strip_tags(trim((string) $this->NAMA_IBU_SISWA));
        }
        if ($this->filled('NAMA_WALI_SISWA')) {
            $data['NAMA_WALI_SISWA'] = strip_tags(trim((string) $this->NAMA_WALI_SISWA));
        }
        if ($this->filled('PEKERJAAN_AYAH_SISWA')) {
            $data['PEKERJAAN_AYAH_SISWA'] = strip_tags(trim((string) $this->PEKERJAAN_AYAH_SISWA));
        }
        if ($this->filled('PEKERJAAN_IBU_SISWA')) {
            $data['PEKERJAAN_IBU_SISWA'] = strip_tags(trim((string) $this->PEKERJAAN_IBU_SISWA));
        }
        if ($this->filled('PEKERJAAN_WALI_SISWA')) {
            $data['PEKERJAAN_WALI_SISWA'] = strip_tags(trim((string) $this->PEKERJAAN_WALI_SISWA));
        }
        if ($this->filled('PASSWORD_SISWA')) {
            $data['PASSWORD_SISWA'] = (string) $this->PASSWORD_SISWA;
        }

        $this->merge($data);
    }

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $currentSiswa = $this->route('siswa');
        $siswaId = $currentSiswa instanceof Siswa ? $currentSiswa->getKey() : $currentSiswa;

        return [
            'ID_PENDAFTARAN' => 'nullable|integer|exists:tr_pendaftaran,ID_PENDAFTARAN',
            'KODE_TA' => 'nullable|integer|exists:ref_ta,KODE_TA',
            'KODE_CALON_SISWA' => [
                'nullable',
                'string',
                'max:20',
                Rule::unique('mst_siswa', 'KODE_CALON_SISWA')->ignore($siswaId, 'ID_SISWA_TETAP'),
            ],
            'NISN_SISWA' => [
                'required',
                'string',
                'size:10',
                Rule::unique('mst_siswa', 'NISN_SISWA')->ignore($siswaId, 'ID_SISWA_TETAP'),
            ],
            'NAMA_SISWA_TETAP' => 'required|string|max:100',
            'TGL_LAHIR_SISWA' => 'nullable|date',
            'TEMPAT_LAHIR_SISWA' => 'nullable|string|max:100',
            'GENDER_SISWA' => 'nullable|string|max:10',
            'GOLDAR_SISWA' => 'nullable|string|max:10',
            'NO_HP_SISWA' => 'nullable|string|max:20',
            'EMAIL_SISWA' => [
                'nullable',
                'email',
                'max:255',
                Rule::unique('mst_siswa', 'EMAIL_SISWA')->ignore($siswaId, 'ID_SISWA_TETAP'),
            ],
            'ALAMAT_JALAN_SISWA' => 'nullable|string|max:100',
            'RT_SISWA' => 'nullable|string|max:3',
            'RW_SISWA' => 'nullable|string|max:3',
            'KELURAHAN_SISWA' => 'nullable|string|max:50',
            'KECAMATAN_SISWA' => 'nullable|string|max:50',
            'KOTA_KAB_SISWA' => 'nullable|string|max:50',
            'PROVINSI_SISWA' => 'nullable|string|max:50',
            'KODE_POS_SISWA' => 'nullable|string|max:6',
            'NIK_SISWA' => [
                'nullable',
                'string',
                'max:20',
                Rule::unique('mst_siswa', 'NIK_SISWA')->ignore($siswaId, 'ID_SISWA_TETAP'),
            ],
            'TAHUN_LULUS' => 'nullable|digits:4',
            'PASSWORD_SISWA' => 'nullable|string|min:6|max:255',
            'NAMA_AYAH_SISWA' => 'nullable|string|max:255',
            'NAMA_IBU_SISWA' => 'nullable|string|max:255',
            'NAMA_WALI_SISWA' => 'nullable|string|max:255',
            'PEKERJAAN_AYAH_SISWA' => 'nullable|string|max:255',
            'PEKERJAAN_IBU_SISWA' => 'nullable|string|max:255',
            'PEKERJAAN_WALI_SISWA' => 'nullable|string|max:255',
            'ID_PROG_KEAHLIAN' => 'nullable|integer|exists:ref_program_keahlian,ID_PROG_KEAHLIAN',
        ];
    }

    public function messages(): array
    {
        return [
            'required' => ':attribute wajib diisi',
            'string' => ':attribute harus berupa teks',
            'integer' => ':attribute harus berupa angka bulat',
            'email' => ':attribute harus berupa email yang valid',
            'date' => ':attribute harus berupa tanggal yang valid',
            'exists' => ':attribute tidak ditemukan',
            'size' => ':attribute harus :size karakter',
            'digits' => ':attribute harus :digits digit',
            'max.string' => ':attribute maksimal :max karakter',
            'min.string' => ':attribute minimal :min karakter',
            'unique' => ':attribute sudah digunakan',
        ];
    }

    public function attributes(): array
    {
        return [
            'ID_PENDAFTARAN' => 'pendaftaran',
            'KODE_TA' => 'tahun ajaran',
            'KODE_CALON_SISWA' => 'kode calon siswa',
            'NISN_SISWA' => 'NISN siswa',
            'NAMA_SISWA_TETAP' => 'nama siswa',
            'TGL_LAHIR_SISWA' => 'tanggal lahir',
            'TEMPAT_LAHIR_SISWA' => 'tempat lahir',
            'GENDER_SISWA' => 'jenis kelamin',
            'GOLDAR_SISWA' => 'golongan darah',
            'NO_HP_SISWA' => 'nomor HP',
            'EMAIL_SISWA' => 'email',
            'ALAMAT_JALAN_SISWA' => 'alamat jalan',
            'RT_SISWA' => 'RT',
            'RW_SISWA' => 'RW',
            'KELURAHAN_SISWA' => 'kelurahan',
            'KECAMATAN_SISWA' => 'kecamatan',
            'KOTA_KAB_SISWA' => 'kota/kabupaten',
            'PROVINSI_SISWA' => 'provinsi',
            'KODE_POS_SISWA' => 'kode pos',
            'NIK_SISWA' => 'NIK',
            'TAHUN_LULUS' => 'tahun lulus',
            'PASSWORD_SISWA' => 'password',
            'NAMA_AYAH_SISWA' => 'nama ayah',
            'NAMA_IBU_SISWA' => 'nama ibu',
            'NAMA_WALI_SISWA' => 'nama wali',
            'PEKERJAAN_AYAH_SISWA' => 'pekerjaan ayah',
            'PEKERJAAN_IBU_SISWA' => 'pekerjaan ibu',
            'PEKERJAAN_WALI_SISWA' => 'pekerjaan wali',
            'ID_PROG_KEAHLIAN' => 'program keahlian',
        ];
    }
}
