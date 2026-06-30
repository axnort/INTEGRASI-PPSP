<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreEvaluasiMandiriRequest extends FormRequest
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
            'detailEvaluasi' => 'required|array|min:1',
            'detailEvaluasi.*.id_mst_evaluasi_mandiri' => 'required|exists:mst_evaluasi_mandiri,ID_MST_EVALUASI_MANDIRI',
            'detailEvaluasi.*.nilai_evaluasi_mandiri' => 'required|numeric|min:0|max:100',
            'detailEvaluasi.*.catatan_khusus_evaluasi' => 'nullable|string',
            'detailEvaluasi.*.rekomendasi_evaluasi' => 'nullable|string',
            'detailEvaluasi.*.tindaklanjut_evaluasi' => 'nullable|string',
            'detailEvaluasi.*.keterangan_evaluasi' => 'nullable|string',
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'detailEvaluasi.required' => 'Detail evaluasi wajib diisi minimal 1 kompetensi',
            'detailEvaluasi.min' => 'Detail evaluasi wajib diisi minimal 1 kompetensi',
            'detailEvaluasi.*.id_mst_evaluasi_mandiri.required' => 'Kompetensi wajib dipilih',
            'detailEvaluasi.*.id_mst_evaluasi_mandiri.exists' => 'Kompetensi tidak ditemukan',
            'detailEvaluasi.*.nilai_evaluasi_mandiri.required' => 'Nilai evaluasi wajib diisi',
            'detailEvaluasi.*.nilai_evaluasi_mandiri.numeric' => 'Nilai evaluasi harus berupa angka',
            'detailEvaluasi.*.nilai_evaluasi_mandiri.min' => 'Nilai evaluasi minimal 0',
            'detailEvaluasi.*.nilai_evaluasi_mandiri.max' => 'Nilai evaluasi maksimal 100',
        ];
    }
}
