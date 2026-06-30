<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class StoreDiskonRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'NAMA_DISKON' => ['required', 'string', 'max:100'],
            'PERSEN_DISKON' => ['required', 'numeric', 'min:0', 'max:100'],
            'STATUS_DISKON' => ['required', 'string'],
            'TGL_MULAI_DISKON' => ['required', 'date'],
            'TGL_SELESAI_DISKON' => ['required', 'date', 'after_or_equal:TGL_MULAI_DISKON'],
        ];
    }
}
