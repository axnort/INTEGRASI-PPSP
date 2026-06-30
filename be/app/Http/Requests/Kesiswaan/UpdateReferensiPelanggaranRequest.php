<?php

namespace App\Http\Requests\Kesiswaan;

use App\Models\KategoriPelanggaran;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateReferensiPelanggaranRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $kategoriId = $this->input('ID_KATEGORI_PELANGGARAN', $this->input('ID_REF_KAT_PELANGGARAN', $this->input('id_kategori_pelanggaran')));
        $jenisPelanggaran = $this->input('JENIS_PELANGGARAN', $this->input('jenis_pelanggaran'));
        $nextValues = [];

        if ($this->has('ID_KATEGORI_PELANGGARAN') || $this->has('ID_REF_KAT_PELANGGARAN') || $this->has('id_kategori_pelanggaran') || $this->has('JENIS_PELANGGARAN') || $this->has('jenis_pelanggaran')) {
            if ($kategoriId) {
                $jenisPelanggaran = KategoriPelanggaran::where('ID_REF_KAT_PELANGGARAN', $kategoriId)
                    ->value('NAMA_KAT_PELANGGARAN');
            }

            $nextValues['ID_REF_KAT_PELANGGARAN'] = $kategoriId;
            $nextValues['JENIS_PELANGGARAN'] = $jenisPelanggaran ? strip_tags(trim($jenisPelanggaran)) : null;
        }

        if ($this->has('NAMA_PELANGGARAN') || $this->has('nama_pelanggaran')) {
            $nextValues['NAMA_PELANGGARAN'] = strip_tags(trim($this->input('NAMA_PELANGGARAN', $this->input('nama_pelanggaran'))));
        }

        if ($this->has('POIN_PELANGGARAN') || $this->has('poin_pelanggaran')) {
            $poinPelanggaran = $this->input('POIN_PELANGGARAN', $this->input('poin_pelanggaran'));
            $nextValues['POIN_PELANGGARAN'] = $poinPelanggaran !== null && $poinPelanggaran !== ''
                ? preg_replace('/[^0-9]/', '', $poinPelanggaran)
                : null;
        }

        $this->merge($nextValues);
    }

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $referensiId = $this->route('id');

        return [
            'NAMA_PELANGGARAN' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique('ref_pelanggaran', 'NAMA_PELANGGARAN')->ignore($referensiId, 'ID_REF_PELANGGARAN'),
            ],
            'ID_REF_KAT_PELANGGARAN' => 'sometimes|required|integer|exists:ref_kat_pelanggaran,ID_REF_KAT_PELANGGARAN',
            'JENIS_PELANGGARAN' => 'sometimes|required|string|max:255',
            'POIN_PELANGGARAN' => 'sometimes|required|integer|min:0|max:500',
        ];
    }

    public function messages(): array
    {
        return [
            'NAMA_PELANGGARAN.required' => 'Nama pelanggaran wajib diisi.',
            'NAMA_PELANGGARAN.string' => 'Nama pelanggaran tidak valid.',
            'NAMA_PELANGGARAN.max' => 'Nama pelanggaran maksimal 255 karakter.',
            'NAMA_PELANGGARAN.unique' => 'Nama pelanggaran ini sudah dipakai oleh data lain.',
            'ID_REF_KAT_PELANGGARAN.required' => 'Jenis kategori wajib dipilih.',
            'ID_REF_KAT_PELANGGARAN.integer' => 'Data kategori tidak valid.',
            'ID_REF_KAT_PELANGGARAN.exists' => 'Kategori pelanggaran tidak ditemukan.',
            'JENIS_PELANGGARAN.required' => 'Kategori pelanggaran tidak ditemukan.',
            'POIN_PELANGGARAN.required' => 'Poin pelanggaran wajib diisi.',
            'POIN_PELANGGARAN.integer' => 'Poin harus berupa angka bulat.',
            'POIN_PELANGGARAN.min' => 'Poin pelanggaran tidak boleh kurang dari 0.',
            'POIN_PELANGGARAN.max' => 'Poin pelanggaran maksimal adalah 500.',
        ];
    }

    public function attributes(): array
    {
        return [
            'NAMA_PELANGGARAN' => 'nama pelanggaran',
            'ID_REF_KAT_PELANGGARAN' => 'jenis kategori',
            'JENIS_PELANGGARAN' => 'jenis kategori',
            'POIN_PELANGGARAN' => 'poin pelanggaran',
        ];
    }
}
