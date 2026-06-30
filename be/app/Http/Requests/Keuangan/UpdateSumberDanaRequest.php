<?php

namespace App\Http\Requests\Keuangan;

use App\Models\Keuangan\RefSumberDana;
use Illuminate\Foundation\Http\FormRequest;

class UpdateSumberDanaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $sumberDanaId = $this->route('id');

        return [
            'REF_ID_REF_DANA' => [
                'sometimes',
                'nullable',
                'integer',
                function ($attribute, $value, $fail) use ($sumberDanaId) {
                    if ($value === null) {
                        return;
                    }

                    if ((int) $value === (int) $sumberDanaId) {
                        $fail('Parent sumber dana tidak boleh diri sendiri.');
                        return;
                    }

                    if (!RefSumberDana::find($value)) {
                        $fail('Parent sumber dana tidak ditemukan.');
                    }
                },
            ],
            'DESKRIPSI_SUMBER_DANA' => 'sometimes|required|string|max:100',
        ];
    }

    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            if (!$this->hasAny(['REF_ID_REF_DANA', 'DESKRIPSI_SUMBER_DANA'])) {
                $validator->errors()->add(
                    'payload',
                    'Minimal satu field harus dikirim untuk mengubah sumber dana.'
                );
                return;
            }

            $sumberDana = RefSumberDana::with('children')->find($this->route('id'));

            if (!$sumberDana) {
                return;
            }

            if ($sumberDana->hasUsage()) {
                $validator->errors()->add(
                    'ID_REF_DANA',
                    'Sumber dana tidak dapat diubah karena sudah dipakai pada RKA, pembukuan kas, atau laporan.'
                );
                return;
            }

            $parentId = $this->input('REF_ID_REF_DANA');
            if ($parentId === null) {
                return;
            }

            if ($this->createsCircularReference($sumberDana->ID_REF_DANA, (int) $parentId)) {
                $validator->errors()->add(
                    'REF_ID_REF_DANA',
                    'Perubahan parent menyebabkan relasi sirkular pada sumber dana.'
                );
            }
        });
    }

    protected function createsCircularReference(int $currentId, int $parentId): bool
    {
        $visited = [];
        $cursor = RefSumberDana::find($parentId);

        while ($cursor) {
            if ($cursor->ID_REF_DANA === $currentId) {
                return true;
            }

            if (in_array($cursor->ID_REF_DANA, $visited, true)) {
                return true;
            }

            $visited[] = $cursor->ID_REF_DANA;
            $cursor = $cursor->parent;
        }

        return false;
    }

    public function messages(): array
    {
        return [
            'REF_ID_REF_DANA.integer' => 'Parent sumber dana harus berupa angka.',
            'DESKRIPSI_SUMBER_DANA.required' => 'Deskripsi sumber dana wajib diisi.',
            'DESKRIPSI_SUMBER_DANA.max' => 'Deskripsi sumber dana maksimal 100 karakter.',
        ];
    }

}
