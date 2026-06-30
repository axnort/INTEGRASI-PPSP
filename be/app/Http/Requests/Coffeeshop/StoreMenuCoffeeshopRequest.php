<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;

class StoreMenuCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'NAMA_MENU_COFFEESHOP' => ['required', 'string', 'max:255'],
            'HARGA_JUAL_MENU' => ['required', 'numeric', 'min:0'],
            'KATEGORI_MENU' => ['required', 'string', 'max:100'],
            'LINK_FOTO_MENU' => ['nullable', 'url', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'LINK_FOTO_MENU.url' => 'Link foto menu harus berupa URL yang valid.',
            'LINK_FOTO_MENU.max' => 'Link foto menu maksimal 255 karakter. Gunakan link gambar langsung, bukan link halaman pencarian.',
        ];
    }
}
