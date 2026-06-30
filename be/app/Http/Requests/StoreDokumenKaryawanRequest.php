<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class StoreDokumenKaryawanRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'nip_karyawan' => ['required', 'string', 'max:20', 'exists:mst_karyawan,NIP_KARYAWAN'],
            'nama_dok_karyawan' => ['required', 'string', 'max:50'],
            'file_dok_karyawan' => ['required', 'file', 'mimes:jpg,png,pdf,docx', 'max:4096'], // image, pdf, or docx
        ];
    }

    public function messages(): array
    {
        return [
            'nip_karyawan.required' => 'NIP Karyawan wajib diisi.',
            'nip_karyawan.max' => 'NIP Karyawan tidak boleh lebih dari 20 karakter.',
            'nip_karyawan.exists' => 'NIP Karyawan tidak ditemukan.',

            'nama_dok_karyawan.required' => 'Nama Karyawan wajib diisi.',
            'nama_dok_karyawan.max' => 'Nama Karyawan tidak boleh lebih dari 50 karakter.',
            'file_dok_karyawan.required' => 'File Karyawan wajib diisi.',
            'file_dok_karyawan.file' => 'File Karyawan tidak valid.',
            'file_dok_karyawan.mimes' => 'File Karyawan tidak valid.',
            'file_dok_karyawan.max' => 'File karyawan maksimal 4MB',
        ];
    }

    // public function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error('Error Validasi', 422, $validator->errors()));
    // }
}
