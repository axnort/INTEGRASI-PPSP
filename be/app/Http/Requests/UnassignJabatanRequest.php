<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class UnassignJabatanRequest extends FormRequest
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
            'nip_karyawan' => 'required|exists:mst_karyawan,NIP_KARYAWAN',
            'id_jabatan'   => 'required|array|min:1', // WAJIB ada dan harus ARRAY
            'id_jabatan.*' => 'exists:ref_jabatan_str,ID_JABATAN',
        ];
    }

    public function messages(): array
    {
        return [
            'nip_karyawan.required' => 'NIP karyawan wajib diisi.',
            'nip_karyawan.exists' => 'NIP karyawan tidak ditemukan.',
            'id_jabatan.required' => 'ID jabatan wajib diisi.',
            'id_jabatan.array' => 'ID jabatan harus berupa array.',
            'id_jabatan.min' => 'Setidaknya harus ada 1 ID jabatan yang di-unassign.',
            'id_jabatan.*.exists' => 'Salah satu ID jabatan tidak ditemukan.',
        ];
    }

    // public function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error('Error Validasi', 422, $validator->errors()));
    // }
}
