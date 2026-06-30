<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class StoreNilaiKinerjaCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'id_jadwal_coffeeshop' => ['required', 'integer', 'exists:jadwal_coffeeshop,ID_JADWAL_COFFEESHOP'],
            'id_siswa_tetap' => ['nullable', 'integer', 'exists:mst_siswa,ID_SISWA_TETAP'],
            'nilai_kinerja' => ['required', 'numeric', 'min:0', 'max:100'],
            'ket_kinerja' => ['nullable', 'string', 'max:255'],
            'nip_validator_koordinator' => ['nullable', 'string', 'exists:mst_karyawan,NIP_KARYAWAN'],
            'detail_penilaian' => ['required', 'array', 'min:1'],
            'detail_penilaian.*.kategori' => ['required', 'string', 'max:100'],
            'detail_penilaian.*.id_elemen_kompetensi' => ['nullable', 'integer', 'exists:ref_elemen_kompetensi_coffeesh,ID_ELEMEN_KOMPETENSI'],
            'detail_penilaian.*.elemen_kompetensi' => ['required', 'string', 'max:255'],
            'detail_penilaian.*.nilai' => ['required', 'numeric', 'min:0', 'max:100'],
            'detail_penilaian.*.id_capaian_kinerja' => ['nullable', 'integer', 'exists:ref_capaian_coffeeshop,ID_CAPAIAN_KINERJA'],
            'detail_penilaian.*.capaian' => ['nullable', 'string', 'max:255'],
            'detail_penilaian.*.keterangan' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return $this->validationMessages();
    }

    public function attributes(): array
    {
        return $this->validationAttributes();
    }

    protected function validationMessages(): array
    {
        return [
            'required' => ':attribute wajib diisi.',
            'required_with' => ':attribute wajib diisi.',
            'array' => ':attribute harus berupa daftar data.',
            'string' => ':attribute harus berupa teks.',
            'numeric' => ':attribute harus berupa angka.',
            'integer' => ':attribute harus berupa angka bulat.',
            'date_format' => ':attribute harus menggunakan format tanggal YYYY-MM-DD.',
            'exists' => ':attribute tidak ditemukan.',
            'min.numeric' => ':attribute minimal :min.',
            'max.numeric' => ':attribute maksimal :max.',
            'max.string' => ':attribute maksimal :max karakter.',
            'detail_penilaian.min' => 'Minimal harus ada satu detail penilaian.',
            'detail_penilaian.*.elemen_kompetensi.max' => 'Teks elemen kompetensi terlalu panjang. Maksimal :max karakter.',
        ];
    }

    protected function validationAttributes(): array
    {
        return [
            'id_jadwal_coffeeshop' => 'jadwal coffeeshop',
            'id_siswa_tetap' => 'siswa',
            'nilai_kinerja' => 'nilai akhir',
            'ket_kinerja' => 'catatan penilaian',
            'nip_validator_koordinator' => 'NIP validator koordinator',
            'detail_penilaian' => 'detail penilaian',
            'detail_penilaian.*.kategori' => 'kategori penilaian',
            'detail_penilaian.*.id_elemen_kompetensi' => 'referensi elemen kompetensi',
            'detail_penilaian.*.elemen_kompetensi' => 'elemen kompetensi',
            'detail_penilaian.*.nilai' => 'nilai elemen kompetensi',
            'detail_penilaian.*.id_capaian_kinerja' => 'referensi capaian penilaian',
            'detail_penilaian.*.capaian' => 'capaian penilaian',
            'detail_penilaian.*.keterangan' => 'keterangan penilaian',
        ];
    }
}
