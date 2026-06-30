<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class StorePkgRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'nip_karyawan'                     => ['required', 'string', 'max:20'],
            'catatan_evaluator'                => ['nullable', 'string'],
            'repair_of_id'                     => ['nullable', 'integer'],
            'detail'                           => ['required', 'array', 'min:1'],
            'detail.*.id_mst_pkg'              => ['required', 'integer'],
            'detail.*.nilai_kompetensi_pkg'    => ['required', 'numeric', 'min:0', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'nip_karyawan.required' => 'NIP guru yang dinilai wajib diisi.',
            'catatan_evaluator.string' => 'Catatan harus berupa teks.',
            'detail.required' => 'Detail penilaian wajib diisi.',
            'detail.min' => 'Isi minimal satu item penilaian.',
        ];
    }

    public function withValidator(Validator $validator)
    {
        $validator->after(function ($validator) {
            $requiredIds = \App\Models\MstPkg::where('IS_DELETE', 0)
                ->pluck('ID_MST_PKG')
                ->toArray();

            $detail = $this->input('detail', []);
            if (!is_array($detail)) {
                return;
            }

            $submittedIds = collect($detail)
                ->pluck('id_mst_pkg')
                ->map(fn($id) => (int) $id)
                ->toArray();

            $missingIds = array_diff($requiredIds, $submittedIds);

            if (!empty($missingIds)) {
                $missingNames = \App\Models\MstPkg::whereIn('ID_MST_PKG', $missingIds)
                    ->pluck('NAMA_KOMPETENSI_PKG')
                    ->toArray();

                $validator->errors()->add(
                    'detail',
                    'Seluruh kompetensi wajib diisi. Kompetensi berikut belum dinilai: ' . implode(', ', $missingNames)
                );
            }
        });
    }
}
