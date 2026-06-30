<?php

namespace App\Http\Requests\Keuangan;

use App\Models\Keuangan\MstCoa;
use Illuminate\Foundation\Http\FormRequest;

class StoreCoaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'MST_ID_MASTER_COA' => [
                'nullable',
                'integer',
                function ($attribute, $value, $fail) {
                    $parent = MstCoa::active()->find($value);

                    if (!$parent) {
                        $fail('Parent COA tidak ditemukan atau sudah dihapus.');
                    }
                },
            ],
            'DESKRIPSI_COA' => 'required|string|max:100',
        ];
    }

    public function messages(): array
    {
        return [
            'DESKRIPSI_COA.required' => 'Deskripsi COA wajib diisi.',
            'DESKRIPSI_COA.max' => 'Deskripsi COA maksimal 100 karakter.',
        ];
    }
}
