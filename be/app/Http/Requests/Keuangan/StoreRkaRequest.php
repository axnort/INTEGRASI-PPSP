<?php

namespace App\Http\Requests\Keuangan;

use App\Models\Keuangan\DtlProgramKerja;
use App\Models\Keuangan\MstProgramKerja;
use Illuminate\Foundation\Http\FormRequest;

class StoreRkaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_PROGRAM_KERJA' => [
                'required',
                'integer',
                function ($attribute, $value, $fail) {
                    $rkt = MstProgramKerja::where('ID_PROGRAM_KERJA', $value)
                        ->where('IS_DELETE', 0)
                        ->first();

                    if (!$rkt) {
                        $fail('Program Kerja (RKT) tidak ditemukan atau telah dihapus.');
                        return;
                    }

                    // Tidak boleh menambah RKA ke RKT yang sudah disetujui/terkunci
                    $status = $rkt->status;
                    if (in_array($status, ['Disetujui', 'Terkunci'])) {
                        $fail("Tidak dapat menambah RKA karena Program Kerja sudah berstatus \"{$status}\".");
                    }
                },
            ],
            'ID_REF_DANA' => 'required|integer|exists:ref_sumber_dana,ID_REF_DANA',
            'QTY' => 'required|integer|min:1',
            'VOLUME' => 'required|integer|min:1',
            'HARGA_SATUAN' => 'required|numeric|min:0',
            'SATUAN' => 'required|string|max:10',
            'TGL_AWAL' => 'nullable|date',
            'TGL_AKHIR' => 'nullable|date|after_or_equal:TGL_AWAL',
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $idProgramKerja = $this->input('ID_PROGRAM_KERJA');
            $nominal = $this->calculateNominal();

            if (!$idProgramKerja || !is_numeric($nominal)) {
                return;
            }

            $rkt = MstProgramKerja::find($idProgramKerja);

            if (!$rkt) {
                return;
            }

            $pagu = (float) $rkt->TOTAL_PROGKER;
            $penggunaanSaatIni = (float) DtlProgramKerja::where('ID_PROGRAM_KERJA', $idProgramKerja)
                ->sum('NOMINAL');
            $sisaPagu = $pagu - $penggunaanSaatIni;

            if ($nominal > $sisaPagu) {
                $validator->errors()->add(
                    'TOTAL_PROGKER',
                    sprintf(
                        'Total anggaran (Rp %s) melebihi sisa pagu Program Kerja (Rp %s).',
                        number_format($nominal, 0, ',', '.'),
                        number_format($sisaPagu, 0, ',', '.')
                    )
                );
            }
        });
    }

    protected function calculateNominal(): float
    {
        return (int) $this->input('QTY', 0)
            * (int) $this->input('VOLUME', 0)
            * (float) $this->input('HARGA_SATUAN', 0);
    }

    public function messages(): array
    {
        return [
            'ID_PROGRAM_KERJA.required' => 'Program Kerja harus dipilih.',
            'ID_REF_DANA.required' => 'Sumber Dana tidak boleh kosong.',
            'QTY.required' => 'QTY tidak boleh kosong.',
            'VOLUME.required' => 'Volume tidak boleh kosong.',
            'HARGA_SATUAN.required' => 'Harga satuan tidak boleh kosong.',
            'SATUAN.required' => 'Satuan tidak boleh kosong.',
            'TGL_AKHIR.after_or_equal' => 'Tanggal akhir harus lebih besar atau sama dengan tanggal awal.',
        ];
    }
}
