<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Foundation\Http\FormRequest;

class UpdatePencatatanPenerimaanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules()
    {
        return [
            'ID_REF_PENERIMAAN'       => 'sometimes|required|exists:ref_penerimaan,ID_REF_PENERIMAAN',
            'ID_REF_DANA'             => 'sometimes|required|exists:ref_sumber_dana,ID_REF_DANA',
            'DESKRIPSI_TR_PENERIMAAN' => 'nullable|string|max:100',
            'TANGGAL_TR_PENERIMAAN'   => 'sometimes|required|date',
            'JUMLAH_TR_PENERIMAAN'    => 'sometimes|required|numeric|min:1',
            'NIP_PENERIMA'            => 'nullable|string|max:20|exists:mst_karyawan,NIP_KARYAWAN',
        ];
    }

    public function messages()
    {
        return [
            'ID_REF_PENERIMAAN.required'       => 'Jenis penerimaan wajib diisi.',
            'ID_REF_PENERIMAAN.exists'         => 'Jenis penerimaan tidak ditemukan.',
            'ID_REF_DANA.required'             => 'Sumber dana wajib diisi.',
            'ID_REF_DANA.exists'               => 'Sumber dana tidak ditemukan.',
            'DESKRIPSI_TR_PENERIMAAN.string'   => 'Deskripsi harus berupa teks.',
            'DESKRIPSI_TR_PENERIMAAN.max'      => 'Deskripsi maksimal 100 karakter.',
            'TANGGAL_TR_PENERIMAAN.required'   => 'Tanggal penerimaan wajib diisi.',
            'TANGGAL_TR_PENERIMAAN.date'       => 'Format tanggal tidak valid.',
            'JUMLAH_TR_PENERIMAAN.required'    => 'Jumlah penerimaan wajib diisi.',
            'JUMLAH_TR_PENERIMAAN.numeric'     => 'Jumlah harus berupa angka.',
            'JUMLAH_TR_PENERIMAAN.min'         => 'Jumlah minimal 1.',
            'NIP_PENERIMA.required'            => 'Penerima wajib diisi.',
            'NIP_PENERIMA.string'              => 'NIP penerima harus berupa teks.',
            'NIP_PENERIMA.max'                 => 'NIP penerima maksimal 20 karakter.',
            'NIP_PENERIMA.exists'              => 'Penerima tidak ditemukan.',
        ];
    }
}
