<?php
namespace App\Http\Requests\Kurikulum;

use Illuminate\Foundation\Http\FormRequest;

class SearchPresensiSiswaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'keyword' => 'required|string|max:255',
        ];
    }
}
