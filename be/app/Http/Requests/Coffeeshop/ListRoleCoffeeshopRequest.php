<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class ListRoleCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'search' => $this->input('search', $this->input('SEARCH')),
            'paginate' => $this->input('paginate', $this->input('PAGINATE')),
            'per_page' => $this->input('per_page', $this->input('PER_PAGE')),
        ]);
    }

    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string'],
            'paginate' => ['nullable', 'boolean'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }
}
