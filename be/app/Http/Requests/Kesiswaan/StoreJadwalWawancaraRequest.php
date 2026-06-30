<?php

namespace App\Http\Requests\Kesiswaan;

use App\Models\Pendaftaran;
use Carbon\Carbon;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StoreJadwalWawancaraRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge([
            'TEMPAT_WAWANCARA' => strip_tags(trim($this->TEMPAT_WAWANCARA)),
            'WAKTU_WAWANCARA' => trim($this->WAKTU_WAWANCARA),
        ]);
    }

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_PENDAFTARAN' => 'required|integer|exists:tr_pendaftaran,ID_PENDAFTARAN',
            'NIP_KARYAWAN' => 'required|string|exists:mst_karyawan,NIP_KARYAWAN',
            'TGL_WAWANCARA' => 'required|date|after_or_equal:today',
            'WAKTU_WAWANCARA' => ['required', 'string', 'max:10', 'regex:/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/'],
            'TEMPAT_WAWANCARA' => 'required|string|max:100',
        ];
    }

    public function messages(): array
    {
        return [
            'ID_PENDAFTARAN.required' => 'Nama calon siswa wajib dipilih.',
            'ID_PENDAFTARAN.integer' => 'Data calon siswa tidak valid.',
            'ID_PENDAFTARAN.exists' => 'Calon siswa yang dipilih tidak ditemukan.',

            'NIP_KARYAWAN.required' => 'Nama pewawancara wajib dipilih.',
            'NIP_KARYAWAN.string' => 'Data pewawancara tidak valid.',
            'NIP_KARYAWAN.exists' => 'Pewawancara yang dipilih tidak ditemukan.',

            'TGL_WAWANCARA.required' => 'Tanggal wawancara wajib diisi.',
            'TGL_WAWANCARA.date' => 'Format tanggal wawancara tidak valid.',
            'TGL_WAWANCARA.after_or_equal' => 'Tanggal wawancara tidak boleh sudah lewat dari hari ini.',

            'WAKTU_WAWANCARA.required' => 'Waktu wawancara wajib diisi.',
            'WAKTU_WAWANCARA.string' => 'Format waktu wawancara tidak valid.',
            'WAKTU_WAWANCARA.max' => 'Waktu wawancara maksimal 10 karakter.',
            'WAKTU_WAWANCARA.regex' => 'Format waktu wawancara harus HH:mm.',

            'TEMPAT_WAWANCARA.required' => 'Lokasi / Link Meet wajib diisi.',
            'TEMPAT_WAWANCARA.string' => 'Lokasi / Link Meet tidak valid.',
            'TEMPAT_WAWANCARA.max' => 'Lokasi / Link Meet maksimal 100 karakter.',
        ];
    }

    public function attributes(): array
    {
        return [
            'ID_PENDAFTARAN' => 'nama calon siswa',
            'NIP_KARYAWAN' => 'nama pewawancara',
            'TGL_WAWANCARA' => 'tanggal wawancara',
            'WAKTU_WAWANCARA' => 'waktu wawancara',
            'TEMPAT_WAWANCARA' => 'lokasi / link meet',
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            if (! $validator->errors()->has('ID_PENDAFTARAN') && ! $this->isPendaftaranEligibleForWawancara()) {
                $validator->errors()->add(
                    'ID_PENDAFTARAN',
                    'Calon siswa belum memenuhi syarat untuk dijadwalkan wawancara.'
                );
            }

            if (
                $validator->errors()->has('TGL_WAWANCARA')
                || $validator->errors()->has('WAKTU_WAWANCARA')
            ) {
                return;
            }

            $tanggalWawancara = Carbon::parse($this->input('TGL_WAWANCARA'))->format('Y-m-d');
            $waktuWawancara = substr((string) $this->input('WAKTU_WAWANCARA'), 0, 5);
            $jadwalWawancara = Carbon::createFromFormat('Y-m-d H:i', "{$tanggalWawancara} {$waktuWawancara}");

            if ($jadwalWawancara->lt(now())) {
                $message = 'Tanggal dan waktu wawancara tidak boleh sudah lewat dari waktu sekarang.';

                $validator->errors()->add('TGL_WAWANCARA', $message);
                $validator->errors()->add('WAKTU_WAWANCARA', $message);
            }
        });
    }

    private function isPendaftaranEligibleForWawancara(): bool
    {
        $exceptWawancaraId = (int) ($this->route('id') ?? 0);

        return Pendaftaran::query()
            ->where('ID_PENDAFTARAN', $this->integer('ID_PENDAFTARAN'))
            ->whereHas('calonSiswa', function ($query) {
                $query->where('IS_DELETE', 0);
            })
            ->where('STATUS_PENDAF', 'TERKIRIM')
            ->where('STATUS_VERIF_BAYAR', 'TERVERIFIKASI')
            ->whereHas('dokumenCalonSiswas')
            ->whereDoesntHave('dokumenCalonSiswas', function ($query) {
                $query->where(function ($dokumenQuery) {
                    $dokumenQuery->whereNull('STATUS_VERIF_DOKUMEN')
                        ->orWhere('STATUS_VERIF_DOKUMEN', '!=', 'TERVERIFIKASI');
                });
            })
            ->whereDoesntHave('wawancaras', function ($query) use ($exceptWawancaraId) {
                if ($exceptWawancaraId > 0) {
                    $query->where('ID_WAWANCARA', '!=', $exceptWawancaraId);
                }
            })
            ->exists();
    }
}
