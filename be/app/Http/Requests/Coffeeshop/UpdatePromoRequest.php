<?php

namespace App\Http\Requests\Coffeeshop;

class UpdatePromoRequest extends StorePromoRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge([
            'jenis' => $this->input('jenis', $this->query('jenis', 'bundling')),
        ]);
    }
}
