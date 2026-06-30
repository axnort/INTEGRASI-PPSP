<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use App\Models\Keuangan\MstKegiatan;

class StoreKegiatanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'DESKRIPSI_KEGIATAN' => [
                'required',
                'string',
                'max:100',
                Rule::unique('mst_kegiatan', 'DESKRIPSI_KEGIATAN')->where(function ($query) {
                    $query->where(function ($q) {
                        $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                    });
                }),
            ],

            'MST_ID_KEGIATAN' => [
                'nullable',
                'integer',
                function ($attribute, $value, $fail) {
                    $parent = MstKegiatan::where('ID_KEGIATAN', $value)
                        ->where(function ($q) {
                            $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                        })->first();

                    if (!$parent) {
                        $fail('Parent kegiatan tidak ditemukan atau sudah dihapus.');
                    }
                },
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'DESKRIPSI_KEGIATAN.required' => 'Deskripsi kegiatan wajib diisi.',
            'DESKRIPSI_KEGIATAN.max'      => 'Deskripsi kegiatan maksimal 100 karakter.',
            'DESKRIPSI_KEGIATAN.unique'   => 'Deskripsi kegiatan sudah digunakan.',
        ];
    }
}
