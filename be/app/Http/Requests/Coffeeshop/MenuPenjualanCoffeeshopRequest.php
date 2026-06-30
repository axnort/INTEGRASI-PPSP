<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class MenuPenjualanCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'session_token' => ['required', 'string'],
            'search' => ['nullable', 'string', 'max:100'],
            'available_only' => ['nullable', 'boolean'],
        ];
    }
}
