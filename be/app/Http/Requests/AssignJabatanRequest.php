<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class AssignJabatanRequest extends FormRequest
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
            'nip_karyawan' => 'required|string|exists:mst_karyawan,NIP_KARYAWAN',
            'data_jabatan' => 'required|array|min:1',
            'data_jabatan.*.id_jabatan' => 'required|integer|exists:ref_jabatan_str,ID_JABATAN',
            'data_jabatan.*.tgl_mulai_jabatan' => 'required|date',
            'data_jabatan.*.tgl_selesai_jabatan' => 'nullable|date|after_or_equal:data_jabatan.*.tgl_mulai_jabatan',
            'data_jabatan.*.no_sk_jabatan' => 'required|string|max:100',
        ];
    }

    // public function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error('Error Validasi', 422, $validator->errors()));
    // }
}
