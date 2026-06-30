<?php

namespace App\Http\Requests\Keuangan;

use Illuminate\Foundation\Http\FormRequest;

class GetActivityLogsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'search' => 'nullable|string',
            'id_access_log' => 'nullable|integer|exists:access_log,ID_ACCESS_LOG',
            'tanggal_mulai' => 'nullable|date_format:Y-m-d H:i:s',
            'tanggal_selesai' => 'nullable|date_format:Y-m-d H:i:s|after_or_equal:tanggal_mulai',
            'sort_by' => 'nullable|in:id,id_access_log,aktor,actor_name,actor_role,aktivitas,activity_description,related_data,tanggal',
            'sort_dir' => 'nullable|in:asc,desc',
            'per_page' => 'nullable|integer|min:1|max:100',
            'page' => 'nullable|integer|min:1',
        ];
    }
}
