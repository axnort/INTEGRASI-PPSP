<?php

namespace App\Http\Requests\Kesiswaan;

use App\Models\KategoriPrestasi;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreReferensiPrestasiRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $kategoriId = $this->input('ID_KATEGORI_PRESTASI', $this->input('ID_REF_KAT_PRESTASI', $this->input('id_kategori_prestasi')));
        $jenisPrestasi = $this->input('JENIS_PRESTASI', $this->input('jenis_prestasi'));

        if ($kategoriId) {
            $jenisPrestasi = KategoriPrestasi::where('ID_REF_KAT_PRESTASI', $kategoriId)
                ->value('NAMA_KAT_PRESTASI');
        }

        $this->merge([
            'NAMA_PRESTASI' => strip_tags(trim($this->input('NAMA_PRESTASI', $this->input('nama_prestasi', '')))),
            'ID_REF_KAT_PRESTASI' => $kategoriId,
            'JENIS_PRESTASI' => $jenisPrestasi ? strip_tags(trim($jenisPrestasi)) : null,
            'POIN_PRESTASI' => $this->input('POIN_PRESTASI', $this->input('poin_prestasi')) !== null && $this->input('POIN_PRESTASI', $this->input('poin_prestasi')) !== ''
                ? preg_replace('/[^0-9]/', '', $this->input('POIN_PRESTASI', $this->input('poin_prestasi')))
                : null,
        ]);
    }

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'NAMA_PRESTASI' => [
                'required',
                'string',
                'max:255',
                Rule::unique('ref_prestasi', 'NAMA_PRESTASI'),
            ],
            'ID_REF_KAT_PRESTASI' => 'required|integer|exists:ref_kategori_prestasi,ID_REF_KAT_PRESTASI',
            'JENIS_PRESTASI' => 'required|string|max:100',
            'POIN_PRESTASI' => 'required|integer|min:0|max:500',
        ];
    }

    public function messages(): array
    {
        return [
            'NAMA_PRESTASI.required' => 'Nama prestasi wajib diisi.',
            'NAMA_PRESTASI.string' => 'Nama prestasi tidak valid.',
            'NAMA_PRESTASI.max' => 'Nama prestasi maksimal 255 karakter.',
            'NAMA_PRESTASI.unique' => 'Nama prestasi ini sudah terdaftar di sistem.',
            'ID_REF_KAT_PRESTASI.required' => 'Jenis prestasi wajib dipilih.',
            'ID_REF_KAT_PRESTASI.integer' => 'Data jenis prestasi tidak valid.',
            'ID_REF_KAT_PRESTASI.exists' => 'Jenis prestasi tidak ditemukan.',
            'JENIS_PRESTASI.required' => 'Jenis prestasi tidak ditemukan.',
            'POIN_PRESTASI.required' => 'Poin prestasi wajib diisi.',
            'POIN_PRESTASI.integer' => 'Poin harus berupa angka bulat.',
            'POIN_PRESTASI.min' => 'Poin prestasi tidak boleh kurang dari 0.',
            'POIN_PRESTASI.max' => 'Poin prestasi terlalu besar (maksimal 500).',
        ];
    }

    public function attributes(): array
    {
        return [
            'NAMA_PRESTASI' => 'nama prestasi',
            'ID_REF_KAT_PRESTASI' => 'jenis prestasi',
            'JENIS_PRESTASI' => 'jenis prestasi',
            'POIN_PRESTASI' => 'poin prestasi',
        ];
    }
}
