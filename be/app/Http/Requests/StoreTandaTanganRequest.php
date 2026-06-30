<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class StoreTandaTanganRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'nip_karyawan' => ['required', 'string', 'max:20'],
            // Mitigasi Keamanan File: File yang di-*upload* harus berupa ekstensi gambar.
            'file_tanda_tangan' => ['required', 'file', 'mimes:png,jpg,jpeg', 'max:2048'] 
        ];
    }

    public function messages(): array
    {
        return [
            'nip_karyawan.required' => 'NIP Karyawan wajib diisi.',
            'nip_karyawan.string' => 'NIP Karyawan harus berupa teks.',
            'nip_karyawan.max' => 'NIP Karyawan tidak boleh lebih dari 20 karakter.',
            'file_tanda_tangan.mimes' => 'Tanda tangan harus berupa file gambar berformat PNG/JPG/JPEG.',
            'file_tanda_tangan.max' => 'Ukuran file tanda tangan maksimal adalah 2MB.',
        ];
    }

    // protected function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error(
    //         'Validasi gagal', 
    //         422, 
    //         $validator->errors()->toArray()
    //     ));
    // }
}
