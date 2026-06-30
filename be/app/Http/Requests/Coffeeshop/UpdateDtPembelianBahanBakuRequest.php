<?php

namespace App\Http\Requests\Coffeeshop;

use App\Services\Coffeeshop\PembelianBahanBakuService;
use Illuminate\Foundation\Http\FormRequest;

class UpdateDtPembelianBahanBakuRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->replace(app(PembelianBahanBakuService::class)->normalizeDetailPayload($this->all(), true));
    }

    public function rules(): array
    {
        return [
            'ID_BAHAN_BAKU' => ['sometimes', 'required', 'integer', 'exists:mst_bahan_baku,ID_BAHAN_BAKU'],
            'JUMLAH_PEMBELIAN' => ['sometimes', 'required', 'numeric', 'gt:0'],
            'SATUAN_PEMBELIAN_BAHAN_BAKU' => ['sometimes', 'required', 'string', 'max:25'],
            'HARGA_PEMBELIAN_BAHAN' => ['sometimes', 'nullable', 'numeric', 'min:0'],
        ];
    }
}
