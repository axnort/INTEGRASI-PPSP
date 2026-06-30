<?php

namespace App\Http\Requests\Coffeeshop;

use App\Models\TrPengeluaranCoffeeshop;
use App\Services\Coffeeshop\PengeluaranService;
use Illuminate\Foundation\Http\FormRequest;

class UpdateTrPengeluaranCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->replace(app(PengeluaranService::class)->normalizePengeluaranPayload($this->all(), true));
    }

    public function rules(): array
    {
        return [
            'TGL_TR_PENGELUARAN' => ['sometimes', 'required', 'date'],
            'KET_PENGELUARAN' => ['sometimes', 'nullable', 'string', 'max:255'],
            'TOTAL_PENGELUARAN' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'DETAIL_PENGELUARAN' => ['sometimes', 'array'],
            'DETAIL_PENGELUARAN.*.ID_DT_PENGELUARAN' => ['nullable', 'integer'],
            'DETAIL_PENGELUARAN.*.LINK_NOTA_PENGELUARAN' => ['nullable', 'string', 'max:255'],
            'DETAIL_PENGELUARAN.*.SUBTOTAL_PENGELUARAN' => ['required_with:DETAIL_PENGELUARAN', 'numeric', 'min:0'],
            'DETAIL_PENGELUARAN.*.DESKRIPSI_PENGELUARAN' => ['required_with:DETAIL_PENGELUARAN', 'string', 'max:255'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            $payload = $this->all();

            if (! array_key_exists('DETAIL_PENGELUARAN', $payload)) {
                return;
            }

            $transaksi = $this->route('trPengeluaranCoffeeshop');

            if (! $transaksi instanceof TrPengeluaranCoffeeshop) {
                return;
            }

            $service = app(PengeluaranService::class);
            $invalidIds = $service->invalidDetailIds($transaksi, $payload['DETAIL_PENGELUARAN'] ?? []);

            if ($invalidIds !== []) {
                $validator->errors()->add(
                    'DETAIL_PENGELUARAN',
                    'Ada detail pengeluaran yang tidak cocok dengan transaksi ini: '.implode(', ', $invalidIds),
                );
            }

            if ($service->hasDuplicateDetailIds($payload['DETAIL_PENGELUARAN'] ?? [])) {
                $validator->errors()->add(
                    'DETAIL_PENGELUARAN',
                    'ID detail pengeluaran tidak boleh duplikat dalam satu request.',
                );
            }
        });
    }
}
