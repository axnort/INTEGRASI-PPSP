<?php

namespace App\Http\Requests\Keuangan;

use App\Models\Keuangan\DtlProgramKerja;
use App\Models\Keuangan\MstProgramKerja;
use Illuminate\Foundation\Http\FormRequest;

class UpdateRkaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_PROGRAM_KERJA' => [
                'integer',
                function ($attribute, $value, $fail) {
                    $rkt = MstProgramKerja::where('ID_PROGRAM_KERJA', $value)
                        ->where('IS_DELETE', 0)
                        ->first();

                    if (!$rkt) {
                        $fail('Program Kerja (RKT) tidak ditemukan atau belum disetujui.');
                    }
                },
            ],
            'ID_REF_DANA' => 'integer|exists:ref_sumber_dana,ID_REF_DANA',
            'QTY' => 'integer|min:1',
            'VOLUME' => 'integer|min:1',
            'HARGA_SATUAN' => 'numeric|min:0',
            'SATUAN' => 'string|max:10',
            'TGL_AWAL' => 'nullable|date',
            'TGL_AKHIR' => 'nullable|date|after_or_equal:TGL_AWAL',
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $idRka = $this->route('id');
            $rkaLama = DtlProgramKerja::with('detailFpds')->find($idRka);

            if (!$rkaLama) {
                return;
            }

            if ($rkaLama->detailFpds()->count() > 0) {
                $validator->errors()->add(
                    'ID_PROGRAM_KERJA',
                    'RKA tidak dapat diubah karena sudah masuk dalam Form Permintaan Dana (FPD) atau Transaksi.'
                );
                return;
            }

            $idProgramKerja = $this->input('ID_PROGRAM_KERJA', $rkaLama->ID_PROGRAM_KERJA);
            $nominalBaru = $this->calculateNominal($rkaLama);

            if (!$idProgramKerja || !is_numeric($nominalBaru)) {
                return;
            }

            $rkt = MstProgramKerja::find($idProgramKerja);

            if (!$rkt) {
                return;
            }

            $pagu = (float) $rkt->TOTAL_PROGKER;
            $penggunaanSaatIni = (float) DtlProgramKerja::where('ID_PROGRAM_KERJA', $idProgramKerja)
                ->where('ID_DT_PROGKER', '!=', $idRka)
                ->sum('NOMINAL');
            $sisaPagu = $pagu - $penggunaanSaatIni;

            if ($nominalBaru > $sisaPagu) {
                $validator->errors()->add(
                    'TOTAL_PROGKER',
                    sprintf(
                        'Total anggaran (Rp %s) melebihi sisa pagu Program Kerja (Rp %s).',
                        number_format($nominalBaru, 0, ',', '.'),
                        number_format($sisaPagu, 0, ',', '.')
                    )
                );
            }
        });
    }

    protected function calculateNominal(DtlProgramKerja $rkaLama): float
    {
        return (int) $this->input('QTY', $rkaLama->QTY)
            * (int) $this->input('VOLUME', $rkaLama->VOLUME)
            * (float) $this->input('HARGA_SATUAN', $rkaLama->HARGA_SATUAN);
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
