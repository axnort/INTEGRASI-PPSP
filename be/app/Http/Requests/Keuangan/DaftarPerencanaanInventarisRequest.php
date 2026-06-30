<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Foundation\Http\FormRequest;

class DaftarPerencanaanInventarisRequest extends FormRequest
{

    public function authorize()
    {
        return true;
    }

    public function rules()
    {
        return [
            'search' => 'nullable|string|max:255',
            'per_page' => 'nullable|integer|min:1',
            'sort_by' => 'nullable|in:kode_coa,nama_barang,periode,qty,harga_satuan,total',
            'sort_dir' => 'nullable|in:asc,desc',
        ];
    }
}
