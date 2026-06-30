<?php

namespace App\Http\Requests\Coffeeshop;

use App\Models\TrPembelianBahanBaku;
use App\Services\Coffeeshop\PembelianBahanBakuService;
use Illuminate\Foundation\Http\FormRequest;

class UpdateTrPembelianBahanBakuRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->replace(app(PembelianBahanBakuService::class)->normalizePembelianPayload($this->all(), true));
    }

    public function rules(): array
    {
        return [
            'ID_JADWAL_COFFEESHOP' => ['sometimes', 'nullable', 'integer', 'exists:jadwal_coffeeshop,ID_JADWAL_COFFEESHOP'],
            'TGL_PEMBELIAN_BAHAN' => ['sometimes', 'required', 'date'],
            'TOTAL_PEMBELIAN' => ['sometimes', 'required', 'numeric', 'min:0'],
            'LINK_NOTA_PEMBELIAN' => ['sometimes', 'nullable', 'string', 'max:255'],
            'DETAIL_PEMBELIAN' => ['sometimes', 'array'],
            'DETAIL_PEMBELIAN.*.ID_DT_PEMBELIAN_BAHAN' => ['nullable', 'integer'],
            'DETAIL_PEMBELIAN.*.ID_BAHAN_BAKU' => ['required_with:DETAIL_PEMBELIAN', 'integer', 'exists:mst_bahan_baku,ID_BAHAN_BAKU'],
            'DETAIL_PEMBELIAN.*.JUMLAH_PEMBELIAN' => ['required_with:DETAIL_PEMBELIAN', 'numeric', 'gt:0'],
            'DETAIL_PEMBELIAN.*.SATUAN_PEMBELIAN_BAHAN_BAKU' => ['required_with:DETAIL_PEMBELIAN', 'string', 'max:25'],
            'DETAIL_PEMBELIAN.*.HARGA_PEMBELIAN_BAHAN' => ['nullable', 'numeric', 'min:0'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            $payload = $this->validatedOrPayload();
            if (! array_key_exists('DETAIL_PEMBELIAN', $payload)) {
                return;
            }

            $transaksi = $this->route('trPembelianBahanBaku');

            if (! $transaksi instanceof TrPembelianBahanBaku) {
                return;
            }

            $service = app(PembelianBahanBakuService::class);
            $invalidIds = $service->invalidDetailIds($transaksi, $payload['DETAIL_PEMBELIAN'] ?? []);

            if ($invalidIds !== []) {
                $validator->errors()->add(
                    'DETAIL_PEMBELIAN',
                    'Ada detail pembelian yang tidak cocok dengan transaksi ini: '.implode(', ', $invalidIds),
                );
            }

            if ($service->hasDuplicateDetailIds($payload['DETAIL_PEMBELIAN'] ?? [])) {
                $validator->errors()->add(
                    'DETAIL_PEMBELIAN',
                    'ID detail pembelian tidak boleh duplikat dalam satu request.',
                );
            }
        });
    }

    protected function validatedOrPayload(): array
    {
        return $this->all();
    }
}
