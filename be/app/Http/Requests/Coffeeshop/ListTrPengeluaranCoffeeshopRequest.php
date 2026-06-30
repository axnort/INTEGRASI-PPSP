<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class ListTrPengeluaranCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string'],
            'tanggal' => ['nullable', 'date'],
            'tanggal_dari' => ['nullable', 'date'],
            'tanggal_sampai' => ['nullable', 'date', 'after_or_equal:tanggal_dari'],
            'periode' => ['nullable', 'date_format:Y-m'],
            'periode_dari' => ['nullable', 'date'],
            'periode_sampai' => ['nullable', 'date', 'after_or_equal:periode_dari'],
            'sort_by' => ['nullable', 'in:ID_TR_PENGELUARAN,TGL_TR_PENGELUARAN,TOTAL_PENGELUARAN'],
            'sort_direction' => ['nullable', 'in:asc,desc,ASC,DESC'],
            'paginate' => ['nullable', 'boolean'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }
}
