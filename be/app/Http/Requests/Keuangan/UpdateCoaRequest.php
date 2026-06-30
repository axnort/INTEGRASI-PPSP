<?php

namespace App\Http\Requests\Keuangan;

use App\Models\Keuangan\MstCoa;
use Illuminate\Foundation\Http\FormRequest;

class UpdateCoaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $coaId = $this->route('id');

        return [
            'MST_ID_MASTER_COA' => [
                'sometimes',
                'nullable',
                'integer',
                function ($attribute, $value, $fail) use ($coaId) {
                    if ($value === null) {
                        return;
                    }

                    if ((int) $value === (int) $coaId) {
                        $fail('Parent COA tidak boleh diri sendiri.');
                        return;
                    }

                    $parent = MstCoa::active()->find($value);
                    if (!$parent) {
                        $fail('Parent COA tidak ditemukan atau sudah dihapus.');
                    }
                },
            ],
            'DESKRIPSI_COA' => ['sometimes', 'required', 'string', 'max:100'],
        ];
    }

    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            if (!$this->hasAny(['MST_ID_MASTER_COA', 'DESKRIPSI_COA'])) {
                $validator->errors()->add(
                    'payload',
                    'Minimal satu field harus dikirim untuk mengubah COA.'
                );
                return;
            }

            $coa = MstCoa::active()->find($this->route('id'));

            if (!$coa) {
                return;
            }

            if ($coa->hasUsage()) {
                $validator->errors()->add(
                    'ID_MASTER_COA',
                    'COA tidak dapat diubah karena sudah dipakai pada RKA atau transaksi.'
                );
                return;
            }

            if (!$this->has('MST_ID_MASTER_COA')) {
                return;
            }

            $parentId = $this->input('MST_ID_MASTER_COA');

            if ($coa->createsCircularReference($parentId === null ? null : (int) $parentId)) {
                $validator->errors()->add(
                    'MST_ID_MASTER_COA',
                    'Perubahan parent menyebabkan relasi sirkular pada COA.'
                );
            }
        });
    }

    public function messages(): array
    {
        return [
            'DESKRIPSI_COA.required' => 'Deskripsi COA wajib diisi.',
            'DESKRIPSI_COA.max' => 'Deskripsi COA maksimal 100 karakter.',
        ];
    }

}
