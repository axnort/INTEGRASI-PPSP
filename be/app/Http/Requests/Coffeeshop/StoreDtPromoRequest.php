<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class StoreDtPromoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_PROMO' => ['required', 'integer'],
            'ID_MENU_COFFEESHOP' => ['required', 'integer'],
            'SUBTOTAL_PROMO' => ['required', 'numeric', 'min:0'],
        ];
    }
}
