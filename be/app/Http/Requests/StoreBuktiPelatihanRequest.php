<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class StoreBuktiPelatihanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $fromId = $this->input('from_id_prestasi_pelatihan');
        
        return [
            'nama_prestasi_pelatihan' => ['required', 'string', 'max:255'],
            'tempat_prestasi_pelatihan' => ['required', 'string', 'max:100'],
            'tgl_prestasi_pelatihan' => ['required', 'date'],
            'ket_prestasi_pelatihan' => ['nullable', 'string', 'max:255'],
            'nama_dok_prestasi_pelatihan' => ['nullable', 'string', 'max:100'],
            'file_bukti' => $fromId 
                ? ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120']
                : ['required', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
            'from_id_prestasi_pelatihan' => ['nullable', 'integer', 'exists:tr_prestasi_pelatihan_karyawan,ID_PRESTASI_PELATIHAN'],
        ];
    }

    public function messages(): array
    {
        return [
            'nama_prestasi_pelatihan.required' => 'Nama pelatihan wajib diisi.',
            'tempat_prestasi_pelatihan.required' => 'Tempat pelatihan wajib diisi.',
            'tgl_prestasi_pelatihan.required' => 'Tanggal pelatihan wajib diisi.',
            'file_bukti.required' => 'File bukti wajib diunggah.',
            'file_bukti.mimes' => 'Format bukti harus jpg, jpeg, png atau pdf.',
            'file_bukti.max' => 'Ukuran file maksimal 5MB.',
        ];
    }

    // public function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error('Error Validasi', 422, $validator->errors()));
    // }
}
