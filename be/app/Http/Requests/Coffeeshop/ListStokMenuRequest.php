<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class ListStokMenuRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'search' => $this->input('search', $this->input('SEARCH')),
            'menu_id' => $this->input('menu_id', $this->input('ID_MENU_COFFEESHOP')),
            'tanggal' => $this->input('tanggal', $this->input('TGL_STOK_MENU')),
            'tanggal_dari' => $this->input('tanggal_dari'),
            'tanggal_sampai' => $this->input('tanggal_sampai'),
            'sort_by' => $this->input('sort_by'),
            'sort_direction' => $this->input('sort_direction'),
            'paginate' => $this->input('paginate'),
            'per_page' => $this->input('per_page'),
        ]);
    }

    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string'],
            'menu_id' => ['nullable', 'integer', 'exists:menu_coffeeshop,ID_MENU_COFFEESHOP'],
            'tanggal' => ['nullable', 'date'],
            'tanggal_dari' => ['nullable', 'date'],
            'tanggal_sampai' => ['nullable', 'date', 'after_or_equal:tanggal_dari'],
            'sort_by' => ['nullable', 'in:ID_STOK_MENU,ID_MENU_COFFEESHOP,TGL_STOK_MENU,JML_STOK_MENU'],
            'sort_direction' => ['nullable', 'in:asc,desc,ASC,DESC'],
            'paginate' => ['nullable', 'boolean'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }
}
