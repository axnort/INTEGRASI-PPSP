<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreIjinRequest extends FormRequest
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
        $fromId = $this->input('from_id_ijin_cuti');

        return [
            'tgl_awal' => ['required', 'date'],
            'tgl_selesai' => ['required', 'date', 'after_or_equal:tgl_awal'],
            'keterangan_ijin_cuti' => ['required', 'string', 'max:255'],
            'file_bukti_ijin_cuti' => $fromId
                ? ['nullable', 'file', 'max:2048', 'mimes:jpg,jpeg,png,pdf']
                : ['required', 'file', 'max:2048', 'mimes:jpg,jpeg,png,pdf'],
            'from_id_ijin_cuti' => ['nullable', 'integer', 'exists:TR_IJIN_CUTI,ID_TR_IC'],
        ];
    }
}
