<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Foundation\Http\FormRequest;

class UpdateUnitRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'NIP_KARYAWAN' => 'required|string|exists:mst_karyawan,NIP_KARYAWAN',
            'KODE_UNIT' => 'required|string|max:10|unique:mst_unit,KODE_UNIT,' . $this->route('id') . ',ID_UNIT',
            'NAMA_UNIT' => 'required|string|max:30|unique:mst_unit,NAMA_UNIT,' . $this->route('id') . ',ID_UNIT',
            'IS_DELETE' => 'nullable|boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'NIP_KARYAWAN.required' => 'NIP Karyawan wajib diisi.',
            'NIP_KARYAWAN.exists' => 'NIP Karyawan tidak ditemukan.',
            'KODE_UNIT.required' => 'Kode unit wajib diisi.',
            'KODE_UNIT.max' => 'Kode unit maksimal 10 karakter.',
            'KODE_UNIT.unique' => 'Kode unit ini sudah digunakan.',
            'NAMA_UNIT.required' => 'Nama unit wajib diisi.',
            'NAMA_UNIT.max' => 'Nama unit maksimal 30 karakter.',
            'NAMA_UNIT.unique' => 'Nama unit ini sudah digunakan.',
        ];
    }
}
