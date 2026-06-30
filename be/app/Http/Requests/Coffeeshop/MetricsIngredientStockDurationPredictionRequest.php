<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class MetricsIngredientStockDurationPredictionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'observation_days' => ['nullable', 'integer', 'min:1', 'max:90'],
        ];
    }
}
