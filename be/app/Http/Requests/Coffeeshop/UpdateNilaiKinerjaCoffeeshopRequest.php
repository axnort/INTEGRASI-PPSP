<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class UpdateNilaiKinerjaCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'id_jadwal_coffeeshop' => ['sometimes', 'required', 'integer', 'exists:jadwal_coffeeshop,ID_JADWAL_COFFEESHOP'],
            'id_siswa_tetap' => ['sometimes', 'nullable', 'integer', 'exists:mst_siswa,ID_SISWA_TETAP'],
            'nilai_kinerja' => ['sometimes', 'required', 'numeric', 'min:0', 'max:100'],
            'ket_kinerja' => ['sometimes', 'nullable', 'string', 'max:255'],
            'nip_validator_koordinator' => ['sometimes', 'nullable', 'string', 'exists:mst_karyawan,NIP_KARYAWAN'],
            'detail_penilaian' => ['sometimes', 'array', 'min:1'],
            'detail_penilaian.*.kategori' => ['required_with:detail_penilaian', 'string', 'max:100'],
            'detail_penilaian.*.id_elemen_kompetensi' => ['nullable', 'integer', 'exists:ref_elemen_kompetensi_coffeesh,ID_ELEMEN_KOMPETENSI'],
            'detail_penilaian.*.elemen_kompetensi' => ['required_with:detail_penilaian', 'string', 'max:255'],
            'detail_penilaian.*.nilai' => ['required_with:detail_penilaian', 'numeric', 'min:0', 'max:100'],
            'detail_penilaian.*.id_capaian_kinerja' => ['nullable', 'integer', 'exists:ref_capaian_coffeeshop,ID_CAPAIAN_KINERJA'],
            'detail_penilaian.*.capaian' => ['nullable', 'string', 'max:255'],
            'detail_penilaian.*.keterangan' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return (new StoreNilaiKinerjaCoffeeshopRequest())->messages();
    }

    public function attributes(): array
    {
        return (new StoreNilaiKinerjaCoffeeshopRequest())->attributes();
    }
}
