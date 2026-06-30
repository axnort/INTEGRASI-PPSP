<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdatePresensiKaryawanRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array|string>
     */
    public function rules(): array
    {
        return [
            'tgl_masuk' => ['sometimes', 'date_format:Y-m-d'],
            'jam_masuk' => ['sometimes', 'date_format:H:i'],
            'jam_keluar' => ['sometimes', 'date_format:H:i'],
            'waktu_masuk' => ['sometimes', 'date_format:Y-m-d H:i:s'],
            'waktu_keluar' => ['sometimes', 'date_format:Y-m-d H:i:s'],
        ];
    }

    public function messages(): array
    {
        return [
            'tgl_masuk.date_format' => 'Format tanggal masuk tidak valid',
            'jam_masuk.date_format' => 'Format jam masuk tidak valid',
            'jam_keluar.date_format' => 'Format jam keluar tidak valid',
        ];
    }

    protected function prepareForValidation()
    {
        // Gabung tanggal dan jam menjadi datetime jika ada
        $data = [];
        
        if ($this->has('tgl_masuk')) {
            if ($this->has('jam_masuk')) {
                $data['waktu_masuk'] = $this->tgl_masuk . ' ' . $this->jam_masuk . ':00';
            }
            if ($this->has('jam_keluar')) {
                $data['waktu_keluar'] = $this->tgl_masuk . ' ' . $this->jam_keluar . ':00';
            }
        }
        
        if (count($data) > 0) {
            $this->merge($data);
        }
    }
}
