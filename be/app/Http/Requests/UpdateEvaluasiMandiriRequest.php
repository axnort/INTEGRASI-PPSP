<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateEvaluasiMandiriRequest extends FormRequest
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
            'detailEvaluasi' => 'sometimes|array|min:1',
            'detailEvaluasi.*.id_mst_evaluasi_mandiri' => 'sometimes|exists:mst_evaluasi_mandiri,ID_MST_EVALUASI_MANDIRI',
            'detailEvaluasi.*.nilai_evaluasi_mandiri' => 'sometimes|numeric|min:0|max:100',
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
            'detailEvaluasi.*.id_mst_evaluasi_mandiri.exists' => 'Kompetensi tidak ditemukan',
            'detailEvaluasi.*.nilai_evaluasi_mandiri.numeric' => 'Nilai evaluasi harus berupa angka',
            'detailEvaluasi.*.nilai_evaluasi_mandiri.min' => 'Nilai evaluasi minimal 0',
            'detailEvaluasi.*.nilai_evaluasi_mandiri.max' => 'Nilai evaluasi maksimal 100',
        ];
    }
}
