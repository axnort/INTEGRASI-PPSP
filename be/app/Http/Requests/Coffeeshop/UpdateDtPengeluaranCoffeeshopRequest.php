<?php

namespace App\Http\Requests\Coffeeshop;

use App\Services\Coffeeshop\PengeluaranService;
use Illuminate\Foundation\Http\FormRequest;

class UpdateDtPengeluaranCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->replace(app(PengeluaranService::class)->normalizeDetailPayload($this->all(), true));
    }

    public function rules(): array
    {
        return [
            'LINK_NOTA_PENGELUARAN' => ['sometimes', 'nullable', 'string', 'max:255'],
            'SUBTOTAL_PENGELUARAN' => ['sometimes', 'required', 'numeric', 'min:0'],
            'DESKRIPSI_PENGELUARAN' => ['sometimes', 'required', 'string', 'max:255'],
        ];
    }
}
