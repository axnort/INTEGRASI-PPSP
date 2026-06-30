<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class PromoKindRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'jenis' => $this->query('jenis'),
        ]);
    }

    public function rules(): array
    {
        return [
            'jenis' => ['nullable', 'in:diskon,bundling'],
        ];
    }
}
