<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class LaporanCoffeeshopFilterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function validationData(): array
    {
        return $this->query->all();
    }

    public function rules(): array
    {
        return [
            'period' => ['nullable', 'string', 'max:30'],
            'period_type' => ['nullable', 'string', 'max:30'],
            'date' => ['nullable', 'date_format:Y-m-d'],
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'year' => ['nullable', 'integer', 'between:2000,2100'],
            'semester' => ['nullable', 'integer', 'in:1,2'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:100'],
            'id_siswa_tetap' => ['nullable', 'integer', 'exists:mst_siswa,ID_SISWA_TETAP'],
            'status_presensi' => ['nullable', 'string', 'max:50'],
        ];
    }
}
