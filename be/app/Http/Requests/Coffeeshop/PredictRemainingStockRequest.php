<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class PredictRemainingStockRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'menu_id' => ['required', 'integer', 'exists:menu_coffeeshop,ID_MENU_COFFEESHOP'],
            'target_date' => ['nullable', 'date_format:Y-m-d'],
        ];
    }
}
