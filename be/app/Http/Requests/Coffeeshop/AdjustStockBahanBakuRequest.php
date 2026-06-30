<?php

namespace App\Http\Requests\Coffeeshop;

use App\Services\Coffeeshop\PembelianBahanBakuService;
use Illuminate\Foundation\Http\FormRequest;

class AdjustStockBahanBakuRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->replace(app(PembelianBahanBakuService::class)->normalizeAdjustmentPayload($this->all()));
    }

    public function rules(): array
    {
        return [
            'PENYESUAIAN_STOK' => ['required', 'array', 'min:1'],
            'PENYESUAIAN_STOK.*.ID_BAHAN_BAKU' => ['required', 'integer', 'exists:mst_bahan_baku,ID_BAHAN_BAKU'],
            'PENYESUAIAN_STOK.*.KUANTITI_STOK_AKHIR' => ['required', 'numeric', 'min:0'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            if (app(PembelianBahanBakuService::class)->hasDuplicateAdjustmentIds($this->all()['PENYESUAIAN_STOK'] ?? [])) {
                $validator->errors()->add(
                    'PENYESUAIAN_STOK',
                    'ID bahan baku pada penyesuaian stok tidak boleh duplikat.',
                );
            }
        });
    }
}
