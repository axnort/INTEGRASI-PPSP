<?php

namespace App\Http\Requests\Coffeeshop;

use App\Services\Coffeeshop\PengeluaranService;
use Illuminate\Foundation\Http\FormRequest;

class StoreTrPengeluaranCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->replace(app(PengeluaranService::class)->normalizePengeluaranPayload($this->all()));
    }

    public function rules(): array
    {
        return [
            'TGL_TR_PENGELUARAN' => ['required', 'date'],
            'KET_PENGELUARAN' => ['nullable', 'string', 'max:255'],
            'TOTAL_PENGELUARAN' => ['nullable', 'numeric', 'min:0'],
            'DETAIL_PENGELUARAN' => ['nullable', 'array', 'min:1'],
            'DETAIL_PENGELUARAN.*.LINK_NOTA_PENGELUARAN' => ['nullable', 'string', 'max:255'],
            'DETAIL_PENGELUARAN.*.SUBTOTAL_PENGELUARAN' => ['required_with:DETAIL_PENGELUARAN', 'numeric', 'min:0'],
            'DETAIL_PENGELUARAN.*.DESKRIPSI_PENGELUARAN' => ['required_with:DETAIL_PENGELUARAN', 'string', 'max:255'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            $payload = $this->all();
            $hasTotal = array_key_exists('TOTAL_PENGELUARAN', $payload) && $payload['TOTAL_PENGELUARAN'] !== null;
            $hasDetail = is_array($payload['DETAIL_PENGELUARAN'] ?? null) && count($payload['DETAIL_PENGELUARAN']) > 0;

            if (! $hasTotal && ! $hasDetail) {
                $validator->errors()->add(
                    'DETAIL_PENGELUARAN',
                    'Isi detail pengeluaran atau total pengeluaran.',
                );
            }
        });
    }
}
