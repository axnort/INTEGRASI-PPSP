<?php

namespace App\Http\Requests\Coffeeshop;

use App\Services\Coffeeshop\PengeluaranService;
use Illuminate\Foundation\Http\FormRequest;

class StoreDtPengeluaranCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->replace(app(PengeluaranService::class)->normalizeDetailPayload($this->all()));
    }

    public function rules(): array
    {
        return [
            'LINK_NOTA_PENGELUARAN' => ['nullable', 'string', 'max:255'],
            'SUBTOTAL_PENGELUARAN' => ['required', 'numeric', 'min:0'],
            'DESKRIPSI_PENGELUARAN' => ['required', 'string', 'max:255'],
        ];
    }
}
