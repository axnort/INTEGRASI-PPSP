<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

class AssignMenuRequest extends FormRequest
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
            'id_jabatan' => ['required', 'exists:ref_jabatan_str,ID_JABATAN'],
            'data_menu' => ['required', 'array', 'min:1'],
            'data_menu.*.id_si_role_menu' => [
                'required',
                Rule::exists('mst_si_menu', 'ID_SI_ROLE_MENU')->where(function ($query) {
                    return $query->where('IS_DELETE', 0);
                }),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'id_jabatan.required' => 'Jabatan tidak boleh kosong.',
            'id_jabatan.exists' => 'Jabatan tidak valid.',
            'data_menu.required' => 'Pilih menu terlebih dahulu.',
            'data_menu.array' => 'Pilih menu terlebih dahulu.',
            'data_menu.min' => 'Pilih setidaknya satu menu.',
            'data_menu.*.id_si_role_menu.required' => 'Jabatan tidak boleh kosong.',
            'data_menu.*.id_si_role_menu.exists' => 'Jabatan tidak valid.',
        ];
    }

    // public function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error('Error Validasi', 422, $validator->errors()));
    // }
}
