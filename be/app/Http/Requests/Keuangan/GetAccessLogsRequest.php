<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Foundation\Http\FormRequest;

class GetAccessLogsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'search' => 'nullable|string',
            'tanggal_mulai' => 'nullable|date_format:Y-m-d H:i:s',
            'tanggal_selesai' => 'nullable|date_format:Y-m-d H:i:s|after_or_equal:tanggal_mulai',
            'sort_by' => 'nullable|in:id,username,role,tanggal,logout,actor_name',
            'sort_dir' => 'nullable|in:asc,desc',
            'per_page' => 'nullable|integer|min:1|max:100',
            'page' => 'nullable|integer|min:1',
        ];
    }
}
