<?php

namespace App\Http\Requests\Kesiswaan;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateJalurPendaftaranRequest extends FormRequest
{
    
    protected function prepareForValidation(): void
    {
        $this->merge([
            'NAMA_JALUR' => strip_tags(trim($this->NAMA_JALUR)),
            'KETERANGAN_JALUR' => $this->KETERANGAN_JALUR ? strip_tags(trim($this->KETERANGAN_JALUR)) : null,
        ]);
    }

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $jalurId = $this->route('id') ?? $this->route('jalur_pendaftaran');

        return [
            'KODE_TA' => [
                'required',
                'integer',
                Rule::exists('ref_ta', 'KODE_TA'),
            ],
            'NAMA_JALUR' => [
                'required',
                'string',
                'max:255',
                Rule::unique('ref_jalur_pendaftaran', 'NAMA_JALUR')
                    ->where(fn ($query) => $query->where('KODE_TA', $this->KODE_TA))
                    ->ignore($jalurId, 'ID_JALUR_PENDAFTARAN'),
            ],
            'TGL_MULAI_JALUR' => 'required|date',
            'TGL_SELESAI_JALUR' => 'required|date|after_or_equal:TGL_MULAI_JALUR',
            'KETERANGAN_JALUR' => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return [
            'KODE_TA.required' => 'Tahun ajaran wajib dipilih',
            'KODE_TA.integer' => 'Tahun ajaran tidak valid',
            'KODE_TA.exists' => 'Tahun ajaran tidak ditemukan',

            'NAMA_JALUR.required' => 'Nama jalur wajib diisi',
            'NAMA_JALUR.string' => 'Nama jalur tidak valid',
            'NAMA_JALUR.max' => 'Nama jalur maksimal 255 karakter',
            'NAMA_JALUR.unique' => 'Nama jalur ini sudah digunakan pada tahun ajaran yang dipilih',

            'TGL_MULAI_JALUR.required' => 'Tanggal mulai wajib diisi',
            'TGL_MULAI_JALUR.date' => 'Tanggal mulai tidak valid',

            'TGL_SELESAI_JALUR.required' => 'Tanggal selesai wajib diisi',
            'TGL_SELESAI_JALUR.date' => 'Tanggal selesai tidak valid',
            'TGL_SELESAI_JALUR.after_or_equal' => 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai',

            'KETERANGAN_JALUR.string' => 'Keterangan tidak valid',
        ];
    }

    public function attributes(): array
    {
        return [
            'KODE_TA' => 'tahun ajaran',
            'NAMA_JALUR' => 'nama jalur',
            'TGL_MULAI_JALUR' => 'tanggal mulai',
            'TGL_SELESAI_JALUR' => 'tanggal selesai',
            'KETERANGAN_JALUR' => 'keterangan',
        ];
    }
}
