<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class UpdateUnitRequest extends FormRequest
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
        $id = $this->route('id_unit');

        return [
            'kode_unit' => ['required', 'string', 'max:30', 'unique:mst_unit,KODE_UNIT,' . $id . ',ID_UNIT'],
            'nama_unit' => ['required', 'string', 'max:30'],
        ];
    }

    public function messages(): array
    {
        return [
            'kode_unit.required' => 'Kode unit wajib diisi.',
            'kode_unit.string' => 'Kode unit harus berupa teks.',
            'kode_unit.max' => 'Kode unit tidak boleh lebih dari 30 karakter.',
            'kode_unit.unique' => 'Kode unit sudah terdaftar.',

            'nama_unit.required' => 'Nama unit wajib diisi.',
            'nama_unit.string' => 'Nama unit harus berupa teks.',
            'nama_unit.max' => 'Nama unit tidak boleh lebih dari 30 karakter.',
        ];
    }

    // public function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error('Validasi Error', 422, $validator->errors()));
    // }
}
