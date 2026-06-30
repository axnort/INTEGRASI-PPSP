<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class ListJadwalCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'tanggal_mulai' => ['nullable', 'date'],
            'tanggal_selesai' => ['nullable', 'date', 'after_or_equal:tanggal_mulai'],
            'tipe_jadwal' => ['nullable', 'in:siswa,guru_pendamping'],
            'id_siswa_tetap' => ['nullable', 'integer', 'exists:mst_siswa,ID_SISWA_TETAP'],
            'nip_karyawan' => ['nullable', 'string', 'exists:mst_karyawan,NIP_KARYAWAN'],
            'id_role_coffeeshop' => ['nullable', 'integer', 'exists:role_coffeeshop,ID_ROLE_COFFEESHOP'],
        ];
    }
}
