<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateJadwalGuruPendampingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'id_role_coffeeshop' => ['sometimes', 'required', 'integer', 'exists:role_coffeeshop,ID_ROLE_COFFEESHOP', Rule::in([5, 6, 7])],
            'nip_karyawan' => ['sometimes', 'required', 'string', 'exists:mst_karyawan,NIP_KARYAWAN'],
            'id_nilai_kinerja' => ['sometimes', 'nullable', 'integer', 'exists:nilai_kinerja_coffeeshop,ID_NILAI_KINERJA'],
            'tanggal_jadwal_coffeeshop' => ['sometimes', 'required', 'date'],
            'status_presensi' => ['sometimes', 'nullable', 'string', 'max:100'],
            'nip_validator_presensi' => ['sometimes', 'nullable', 'string', 'exists:mst_karyawan,NIP_KARYAWAN'],
        ];
    }
}
