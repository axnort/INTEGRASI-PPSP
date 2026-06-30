<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use App\Models\Keuangan\MstKegiatan;

class UpdateKegiatanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $id = $this->route('id') ?? $this->route('kegiatan');

        return [
            'DESKRIPSI_KEGIATAN' => [
                'required',
                'string',
                'max:100',
                Rule::unique('mst_kegiatan', 'DESKRIPSI_KEGIATAN')
                    ->ignore($id, 'ID_KEGIATAN')
                    ->where(function ($query) {
                        $query->where(function ($q) {
                            $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                        });
                    }),
            ],

            'MST_ID_KEGIATAN' => [
                'nullable',
                'integer',
                function ($attribute, $value, $fail) use ($id) {
                    if ($value === null) {
                        return;
                    }

                    if ((int) $value === (int) $id) {
                        $fail('Kegiatan tidak boleh menjadi parent dari dirinya sendiri.');
                        return;
                    }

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
