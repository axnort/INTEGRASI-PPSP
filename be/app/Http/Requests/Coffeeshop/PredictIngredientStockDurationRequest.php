<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class PredictIngredientStockDurationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'bahan_baku_id' => ['required', 'integer', 'exists:mst_bahan_baku,ID_BAHAN_BAKU'],
            'observation_days' => ['nullable', 'integer', 'min:1', 'max:90'],
        ];
    }
}
