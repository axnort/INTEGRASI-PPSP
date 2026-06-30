<?php

namespace App\Http\Requests\perpustakaan;

use App\Responses\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

class StoreKoleksiBukuRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $categoryInput = $this->input(
            'ID_REF_KOLEKSI',
            $this->input('ID_REF_KOLEKSI_LIST', [])
        );
        $categoryIds = is_array($categoryInput) ? $categoryInput : [$categoryInput];

        $this->merge([
            'ID_REF_KOLEKSI_LIST' => collect($categoryIds)
                ->filter(fn ($id) => $id !== null && $id !== '')
                ->map(fn ($id) => (int) $id)
                ->unique()
                ->values()
                ->all(),
        ]);
    }

    public function rules(): array
    {
        return [
            'ISBN' => ['required', 'string', 'max:25', 'unique:mst_koleksi_buku,ISBN'],
            'ID_REF_KOLEKSI_LIST' => ['required', 'array', 'min:1'],
            'ID_REF_KOLEKSI_LIST.*' => [
                'integer',
                Rule::exists('ref_koleksi', 'ID_REF_KOLEKSI')
                    ->where('IS_DELETE', false),
            ],
            'JUDUL_KOLEKSI' => ['required', 'string', 'max:255'],
            'PENGARANG' => ['nullable', 'string', 'max:25'],
            'PENERBIT' => ['nullable', 'string', 'max:25'],
            'TAHUN' => ['nullable', 'digits:4'],
            'TGL_MASUK_KOLEKSI' => ['nullable', 'date'],
            'JUMLAH_EKSEMPLAR' => ['nullable', 'integer', 'min:0'],
            'JUMLAH_HALAMAN' => ['nullable', 'integer', 'min:0'],
            'UKURAN_BUKU' => ['nullable', 'string', 'max:25'],
            'BIBLIOGRAFI' => ['nullable', 'string', 'max:255'],
            'INDEKS_AWAL_AKHIR' => ['nullable', 'integer', 'min:0'],
            'KETERANGAN_BUKU' => ['nullable', 'string', 'max:255'],
            'NO_RAK_BUKU' => ['nullable', 'string', 'max:100'],
            'LINK_COVER_BUKU' => ['nullable', 'string', 'max:255'],
            'COVER_BUKU' => [
                'nullable',
                'file',
                'mimetypes:image/jpeg,image/png,image/webp',
                'mimes:jpg,jpeg,png,webp',
                'max:2048',
            ],
            'REMOVE_COVER_BUKU' => ['nullable', 'boolean'],
            'IS_DELETE' => ['nullable', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'ISBN.required' => 'ISBN wajib diisi.',
            'ISBN.unique' => 'ISBN sudah terdaftar.',
            'ID_REF_KOLEKSI_LIST.required' => 'Kategori koleksi wajib dipilih.',
            'ID_REF_KOLEKSI_LIST.min' => 'Minimal satu kategori koleksi harus dipilih.',
            'ID_REF_KOLEKSI_LIST.*.exists' => 'Kategori koleksi tidak ditemukan atau tidak aktif.',
            'JUDUL_KOLEKSI.required' => 'Judul koleksi wajib diisi.',
            'TAHUN.digits' => 'Tahun terbit harus 4 digit angka.',
            'TGL_MASUK_KOLEKSI.date' => 'Tanggal masuk harus berupa tanggal yang valid.',
            'JUMLAH_EKSEMPLAR.integer' => 'Jumlah eksemplar harus berupa angka bulat.',
            'JUMLAH_EKSEMPLAR.min' => 'Jumlah eksemplar minimal 0.',
            'JUMLAH_HALAMAN.integer' => 'Jumlah halaman harus berupa angka bulat.',
            'JUMLAH_HALAMAN.min' => 'Jumlah halaman minimal 0.',
            'INDEKS_AWAL_AKHIR.integer' => 'Indeks awal/akhir harus berupa angka bulat.',
            'INDEKS_AWAL_AKHIR.min' => 'Indeks awal/akhir minimal 0.',
            'COVER_BUKU.mimes' => 'Cover buku harus berupa JPG, JPEG, PNG, atau WebP.',
            'COVER_BUKU.max' => 'Ukuran cover buku maksimal 2 MB.',
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(
            ApiResponse::error('Error Validasi', 422, $validator->errors())
        );
    }
}
