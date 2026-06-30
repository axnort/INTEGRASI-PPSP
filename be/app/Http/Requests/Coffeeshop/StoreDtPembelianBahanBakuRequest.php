<?php

namespace App\Http\Requests\Coffeeshop;

use App\Services\Coffeeshop\PembelianBahanBakuService;
use Illuminate\Foundation\Http\FormRequest;

class StoreDtPembelianBahanBakuRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->replace(app(PembelianBahanBakuService::class)->normalizeDetailPayload($this->all()));
    }

    public function rules(): array
    {
        return [
            'ID_BAHAN_BAKU' => ['required', 'integer', 'exists:mst_bahan_baku,ID_BAHAN_BAKU'],
            'JUMLAH_PEMBELIAN' => ['required', 'numeric', 'gt:0'],
            'SATUAN_PEMBELIAN_BAHAN_BAKU' => ['required', 'string', 'max:25'],
            'HARGA_PEMBELIAN_BAHAN' => ['nullable', 'numeric', 'min:0'],
        ];
    }
}
