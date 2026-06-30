<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class CreateManualSchedule extends FormRequest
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
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'nip_guru_dinilai' => ['required', 'string'],
            'nip_penilai_1'    => ['required', 'string', 'different:nip_guru_dinilai'],
            'nip_penilai_2'    => ['required', 'string', 'different:nip_guru_dinilai', 'different:nip_penilai_1'],
            'tgl_tr_pkg'       => ['nullable', 'date_format:Y-m-d'],
        ];
    }

    /**
     * Get the validation error messages.
     */
    public function messages(): array
    {
        return [
            'nip_guru_dinilai.required' => 'NIP Guru dinilai wajib diisi.',
            'nip_penilai_1.required'    => 'NIP Penilai 1 wajib diisi.',
            'nip_penilai_1.different'   => 'Penilai 1 tidak boleh sama dengan guru yang dinilai.',
            'nip_penilai_2.required'    => 'NIP Penilai 2 wajib diisi.',
            'nip_penilai_2.different'   => 'Penilai 2 tidak boleh sama dengan guru yang dinilai maupun penilai 1.',
            'tgl_tr_pkg.date_format'    => 'Format tanggal tidak sesuai (Y-m-d).',
        ];
    }
}
