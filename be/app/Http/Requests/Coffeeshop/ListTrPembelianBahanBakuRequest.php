<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class ListTrPembelianBahanBakuRequest extends FormRequest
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
            'ID_BAHAN_BAKU' => ['nullable', 'integer', 'exists:mst_bahan_baku,ID_BAHAN_BAKU'],
            'id_bahan_baku' => ['nullable', 'integer', 'exists:mst_bahan_baku,ID_BAHAN_BAKU'],
            'bahan_baku_id' => ['nullable', 'integer', 'exists:mst_bahan_baku,ID_BAHAN_BAKU'],
            'ID_JADWAL_COFFEESHOP' => ['nullable', 'integer', 'exists:jadwal_coffeeshop,ID_JADWAL_COFFEESHOP'],
            'id_jadwal_coffeeshop' => ['nullable', 'integer', 'exists:jadwal_coffeeshop,ID_JADWAL_COFFEESHOP'],
            'jadwal_id' => ['nullable', 'integer', 'exists:jadwal_coffeeshop,ID_JADWAL_COFFEESHOP'],
            'sort_by' => ['nullable', 'in:ID_TR_PEMBELIAN_BAHAN,ID_JADWAL_COFFEESHOP,TGL_PEMBELIAN_BAHAN,TOTAL_PEMBELIAN'],
            'sort_direction' => ['nullable', 'in:asc,desc,ASC,DESC'],
            'paginate' => ['nullable', 'boolean'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }
}
