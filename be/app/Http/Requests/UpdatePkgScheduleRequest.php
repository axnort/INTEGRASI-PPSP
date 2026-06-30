<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdatePkgScheduleRequest extends FormRequest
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
            'id_tr_pkg_1' => ['required', 'integer'],
            'id_tr_pkg_2' => ['required', 'integer'],

            'id_tr_jadwal' => ['required', 'integer'],

            'nip_penilai_pertama' => ['required', 'string'],
            'nip_penilai_kedua' => ['required', 'string', 'different:nip_penilai_pertama'],
        ];
    }

    public function messages(): array
    {
        return [
            'id_tr_pkg_1.required' => 'ID PKG pertama wajib diisi.',
            'id_tr_pkg_2.required' => 'ID PKG kedua wajib diisi.',

            'id_tr_jadwal.required' => 'Jadwal wajib dipilih.',

            'nip_penilai_pertama.required' => 'Penilai pertama wajib dipilih.',
            'nip_penilai_kedua.required' => 'Penilai kedua wajib dipilih.',
            'nip_penilai_kedua.different' => 'Penilai pertama dan kedua tidak boleh sama.',
        ];
    }
}
