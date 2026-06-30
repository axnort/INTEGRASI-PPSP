<?php

namespace App\Http\Requests\Coffeeshop;

use App\Services\Coffeeshop\PembelianBahanBakuService;
use Illuminate\Foundation\Http\FormRequest;

class StoreTrPembelianBahanBakuRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->replace(app(PembelianBahanBakuService::class)->normalizePembelianPayload($this->all()));
    }

    public function rules(): array
    {
        return [
            'ID_JADWAL_COFFEESHOP' => ['nullable', 'integer', 'exists:jadwal_coffeeshop,ID_JADWAL_COFFEESHOP'],
            'TGL_PEMBELIAN_BAHAN' => ['required', 'date'],
            'TOTAL_PEMBELIAN' => ['required', 'numeric', 'min:0'],
            'LINK_NOTA_PEMBELIAN' => ['nullable', 'string', 'max:255'],
            'DETAIL_PEMBELIAN' => ['nullable', 'array', 'min:1'],
            'DETAIL_PEMBELIAN.*.ID_BAHAN_BAKU' => ['required_with:DETAIL_PEMBELIAN', 'integer', 'exists:mst_bahan_baku,ID_BAHAN_BAKU'],
            'DETAIL_PEMBELIAN.*.JUMLAH_PEMBELIAN' => ['required_with:DETAIL_PEMBELIAN', 'numeric', 'gt:0'],
            'DETAIL_PEMBELIAN.*.SATUAN_PEMBELIAN_BAHAN_BAKU' => ['required_with:DETAIL_PEMBELIAN', 'string', 'max:25'],
            'DETAIL_PEMBELIAN.*.HARGA_PEMBELIAN_BAHAN' => ['nullable', 'numeric', 'min:0'],
        ];
    }
}
