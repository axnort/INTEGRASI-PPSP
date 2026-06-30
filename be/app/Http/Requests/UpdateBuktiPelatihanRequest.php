<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class UpdateBuktiPelatihanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'nama_prestasi_pelatihan' => ['nullable', 'string', 'max:255'],
            'tempat_prestasi_pelatihan' => ['nullable', 'string', 'max:100'],
            'tgl_prestasi_pelatihan' => ['nullable', 'date'],
            'ket_prestasi_pelatihan' => ['nullable', 'string', 'max:255'],
            'nama_dok_prestasi_pelatihan' => ['nullable', 'string', 'max:100'],
            'file_bukti' => ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
            'action' => ['nullable', 'in:approve,reject'],
            'catatan_validator' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return [
            'file_bukti.mimes' => 'Format bukti harus jpg, jpeg, png atau pdf.',
            'file_bukti.max' => 'Ukuran file maksimal 5MB.',
        ];
    }

    // public function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error('Error Validasi', 422, $validator->errors()));
    // }
}
