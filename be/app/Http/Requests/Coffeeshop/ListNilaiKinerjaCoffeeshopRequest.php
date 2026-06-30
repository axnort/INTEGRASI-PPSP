<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class ListNilaiKinerjaCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'tanggal' => ['nullable', 'date_format:Y-m-d'],
            'tanggal_mulai' => ['nullable', 'date_format:Y-m-d'],
            'tanggal_selesai' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:tanggal_mulai'],
            'id_siswa_tetap' => ['nullable', 'integer', 'exists:mst_siswa,ID_SISWA_TETAP'],
        ];
    }

    public function messages(): array
    {
        return $this->validationMessages();
    }

    public function attributes(): array
    {
        return $this->validationAttributes();
    }

    protected function validationMessages(): array
    {
        return [
            'required' => ':attribute wajib diisi.',
            'required_with' => ':attribute wajib diisi.',
            'array' => ':attribute harus berupa daftar data.',
            'string' => ':attribute harus berupa teks.',
            'numeric' => ':attribute harus berupa angka.',
            'integer' => ':attribute harus berupa angka bulat.',
            'date_format' => ':attribute harus menggunakan format tanggal YYYY-MM-DD.',
            'exists' => ':attribute tidak ditemukan.',
            'min.numeric' => ':attribute minimal :min.',
            'max.numeric' => ':attribute maksimal :max.',
            'max.string' => ':attribute maksimal :max karakter.',
        ];
    }

    protected function validationAttributes(): array
    {
        return [
            'tanggal' => 'tanggal',
            'tanggal_mulai' => 'tanggal mulai',
            'tanggal_selesai' => 'tanggal selesai',
            'id_siswa_tetap' => 'siswa',
        ];
    }
}
