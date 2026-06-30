<?php

namespace App\Http\Requests\perpustakaan;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

class StoreKoleksiLaporanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_PKL_SISWA' => [
                'required',
                'integer',
                Rule::exists('pkl_siswa', 'ID_PKL_SISWA')
                    ->where(fn ($query) => $query->whereRaw('LOWER(TRIM(STATUS_PKL_SISWA)) = ?', ['laporan terverifikasi'])),
                Rule::unique('mst_koleksi_laporan', 'ID_PKL_SISWA')
                    ->where('IS_DELETE', false),
            ],
            'IS_DELETE' => ['nullable', 'boolean'],
            'JUMLAH_COPY' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'ID_PKL_SISWA.required' => 'PKL siswa wajib dipilih.',
            'ID_PKL_SISWA.integer' => 'ID PKL siswa harus berupa angka.',
            'ID_PKL_SISWA.exists' => 'Laporan hanya bisa ditambahkan jika status PKL siswa sudah Laporan Terverifikasi.',
            'ID_PKL_SISWA.unique' => 'PKL siswa sudah terdaftar sebagai koleksi laporan.',
            'IS_DELETE.boolean' => 'Status data harus bernilai true atau false.',
            'JUMLAH_COPY.integer' => 'Jumlah copy harus berupa angka.',
            'JUMLAH_COPY.min' => 'Jumlah copy minimal 1.',
            'JUMLAH_COPY.max' => 'Jumlah copy maksimal 100.',
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(
            ApiResponse::error('Error Validasi', 422, $validator->errors())
        );
    }
}
