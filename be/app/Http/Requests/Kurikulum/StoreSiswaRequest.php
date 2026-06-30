<?php

namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreSiswaRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge([
            'KODE_CALON_SISWA' => $this->filled('KODE_CALON_SISWA') ? trim((string) $this->KODE_CALON_SISWA) : $this->KODE_CALON_SISWA,
            'NISN_SISWA' => $this->filled('NISN_SISWA') ? preg_replace('/[^0-9]/', '', (string) $this->NISN_SISWA) : $this->NISN_SISWA,
            'NAMA_SISWA_TETAP' => $this->filled('NAMA_SISWA_TETAP') ? strip_tags(trim((string) $this->NAMA_SISWA_TETAP)) : $this->NAMA_SISWA_TETAP,
            'TEMPAT_LAHIR_SISWA' => $this->filled('TEMPAT_LAHIR_SISWA') ? strip_tags(trim((string) $this->TEMPAT_LAHIR_SISWA)) : $this->TEMPAT_LAHIR_SISWA,
            'GENDER_SISWA' => $this->filled('GENDER_SISWA') ? trim((string) $this->GENDER_SISWA) : $this->GENDER_SISWA,
            'GOLDAR_SISWA' => $this->filled('GOLDAR_SISWA') ? trim((string) $this->GOLDAR_SISWA) : $this->GOLDAR_SISWA,
            'NO_HP_SISWA' => $this->filled('NO_HP_SISWA') ? preg_replace('/[^0-9]/', '', (string) $this->NO_HP_SISWA) : $this->NO_HP_SISWA,
            'EMAIL_SISWA' => $this->filled('EMAIL_SISWA') ? strtolower(trim((string) $this->EMAIL_SISWA)) : $this->EMAIL_SISWA,
            'ALAMAT_JALAN_SISWA' => $this->filled('ALAMAT_JALAN_SISWA') ? strip_tags(trim((string) $this->ALAMAT_JALAN_SISWA)) : $this->ALAMAT_JALAN_SISWA,
            'RT_SISWA' => $this->filled('RT_SISWA') ? str_pad(preg_replace('/[^0-9]/', '', (string) $this->RT_SISWA), 3, '0', STR_PAD_LEFT) : $this->RT_SISWA,
            'RW_SISWA' => $this->filled('RW_SISWA') ? str_pad(preg_replace('/[^0-9]/', '', (string) $this->RW_SISWA), 3, '0', STR_PAD_LEFT) : $this->RW_SISWA,
            'KELURAHAN_SISWA' => $this->filled('KELURAHAN_SISWA') ? strip_tags(trim((string) $this->KELURAHAN_SISWA)) : $this->KELURAHAN_SISWA,
            'KECAMATAN_SISWA' => $this->filled('KECAMATAN_SISWA') ? strip_tags(trim((string) $this->KECAMATAN_SISWA)) : $this->KECAMATAN_SISWA,
            'KOTA_KAB_SISWA' => $this->filled('KOTA_KAB_SISWA') ? strip_tags(trim((string) $this->KOTA_KAB_SISWA)) : $this->KOTA_KAB_SISWA,
            'PROVINSI_SISWA' => $this->filled('PROVINSI_SISWA') ? strip_tags(trim((string) $this->PROVINSI_SISWA)) : $this->PROVINSI_SISWA,
            'KODE_POS_SISWA' => $this->filled('KODE_POS_SISWA') ? preg_replace('/[^0-9]/', '', (string) $this->KODE_POS_SISWA) : $this->KODE_POS_SISWA,
            'NIK_SISWA' => $this->filled('NIK_SISWA') ? preg_replace('/[^0-9]/', '', (string) $this->NIK_SISWA) : $this->NIK_SISWA,
            'NAMA_AYAH_SISWA' => $this->filled('NAMA_AYAH_SISWA') ? strip_tags(trim((string) $this->NAMA_AYAH_SISWA)) : $this->NAMA_AYAH_SISWA,
            'NAMA_IBU_SISWA' => $this->filled('NAMA_IBU_SISWA') ? strip_tags(trim((string) $this->NAMA_IBU_SISWA)) : $this->NAMA_IBU_SISWA,
            'NAMA_WALI_SISWA' => $this->filled('NAMA_WALI_SISWA') ? strip_tags(trim((string) $this->NAMA_WALI_SISWA)) : $this->NAMA_WALI_SISWA,
            'PEKERJAAN_AYAH_SISWA' => $this->filled('PEKERJAAN_AYAH_SISWA') ? strip_tags(trim((string) $this->PEKERJAAN_AYAH_SISWA)) : $this->PEKERJAAN_AYAH_SISWA,
            'PEKERJAAN_IBU_SISWA' => $this->filled('PEKERJAAN_IBU_SISWA') ? strip_tags(trim((string) $this->PEKERJAAN_IBU_SISWA)) : $this->PEKERJAAN_IBU_SISWA,
            'PEKERJAAN_WALI_SISWA' => $this->filled('PEKERJAAN_WALI_SISWA') ? strip_tags(trim((string) $this->PEKERJAAN_WALI_SISWA)) : $this->PEKERJAAN_WALI_SISWA,
            'PASSWORD_SISWA' => $this->filled('PASSWORD_SISWA') ? (string) $this->PASSWORD_SISWA : $this->PASSWORD_SISWA,
        ]);
    }

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_PENDAFTARAN' => 'nullable|integer|exists:tr_pendaftaran,ID_PENDAFTARAN',
            'KODE_TA' => 'nullable|integer|exists:ref_ta,KODE_TA',
            'KODE_CALON_SISWA' => 'nullable|string|max:20|unique:mst_siswa,KODE_CALON_SISWA',
            'NISN_SISWA' => 'required|string|size:10|unique:mst_siswa,NISN_SISWA',
            'NAMA_SISWA_TETAP' => 'required|string|max:100',
            'TGL_LAHIR_SISWA' => 'nullable|date',
            'TEMPAT_LAHIR_SISWA' => 'nullable|string|max:100',
            'GENDER_SISWA' => 'nullable|string|max:10',
            'GOLDAR_SISWA' => 'nullable|string|max:10',
            'NO_HP_SISWA' => 'nullable|string|max:20',
            'EMAIL_SISWA' => 'nullable|email|max:255|unique:mst_siswa,EMAIL_SISWA',
            'ALAMAT_JALAN_SISWA' => 'nullable|string|max:100',
            'RT_SISWA' => 'nullable|string|max:3',
            'RW_SISWA' => 'nullable|string|max:3',
            'KELURAHAN_SISWA' => 'nullable|string|max:50',
            'KECAMATAN_SISWA' => 'nullable|string|max:50',
            'KOTA_KAB_SISWA' => 'nullable|string|max:50',
            'PROVINSI_SISWA' => 'nullable|string|max:50',
            'KODE_POS_SISWA' => 'nullable|string|max:6',
            'NIK_SISWA' => 'nullable|string|max:20|unique:mst_siswa,NIK_SISWA',
            'TAHUN_LULUS' => 'nullable|digits:4',
            'PASSWORD_SISWA' => 'required|string|min:6|max:255',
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
            'numeric' => ':attribute harus berupa angka',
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
