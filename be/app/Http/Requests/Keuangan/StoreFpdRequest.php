<?php

namespace App\Http\Requests\Keuangan;

use App\Models\Keuangan\DtlProgramKerja;
use App\Models\Keuangan\FpdAnggaran;
use App\Models\Keuangan\MstProgramKerja;
use Illuminate\Foundation\Http\FormRequest;

class StoreFpdRequest extends FormRequest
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
                    $progker = MstProgramKerja::where('ID_PROGRAM_KERJA', $value)
                        ->where(function ($q) {
                            $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                        })
                        ->first();

                    if (!$progker) {
                        $fail('Program Kerja tidak ditemukan atau sudah dihapus.');
                        return;
                    }

                    if (!$progker->detailProgramKerjas()->exists()) {
                        $fail('Program Kerja belum memiliki detail anggaran (RKA). Tambahkan RKA terlebih dahulu.');
                        return;
                    }

                    if ($progker->trPms()->exists()) {
                        $fail('Program Kerja sudah dievaluasi (Penjaminan Mutu). Tidak dapat membuat FPD baru untuk program kerja yang sudah ditutup.');
                    }
                },
            ],
            'TGL_FPD' => ['required', 'date'],
            'detail' => ['required', 'array', 'min:1'],
            'detail.*.ID_DT_PROGKER' => ['required', 'integer', 'exists:dtl_program_kerja,ID_DT_PROGKER'],
            'detail.*.QTY' => ['required', 'integer', 'min:1'],
            'detail.*.VOLUME' => ['required', 'integer', 'min:1'],
            'detail.*.HARGA_SATUAN' => ['required', 'numeric', 'min:0'],
            'detail.*.SATUAN' => ['nullable', 'string', 'max:10'],
            'detail.*.LINK_BUKTI_NOTA_FPD' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $idProgker = $this->input('ID_PROGRAM_KERJA');
            $detail = $this->input('detail', []);

            if (!$idProgker || empty($detail)) {
                return;
            }

            $totalFpd = collect($detail)->sum(function ($item) {
                return (int) ($item['QTY'] ?? 0) * (int) ($item['VOLUME'] ?? 0) * (float) ($item['HARGA_SATUAN'] ?? 0);
            });

            $progker = MstProgramKerja::find($idProgker);
            if (!$progker) {
                return;
            }

            $pagu = (float) $progker->TOTAL_PROGKER;
            $terpakaiSebelumnya = FpdAnggaran::where('ID_PROGRAM_KERJA', $idProgker)->sum('NOMINAL_FPD');
            $sisaPagu = $pagu - $terpakaiSebelumnya;

            if ($totalFpd > $sisaPagu) {
                $validator->errors()->add(
                    'NOMINAL_FPD',
                    sprintf(
                        'Total FPD (Rp %s) melebihi sisa pagu Program Kerja (Rp %s). Pagu awal: Rp %s.',
                        number_format($totalFpd, 0, ',', '.'),
                        number_format($sisaPagu, 0, ',', '.'),
                        number_format($pagu, 0, ',', '.')
                    )
                );
            }

            foreach ($detail as $idx => $item) {
                $dtlProgker = DtlProgramKerja::find($item['ID_DT_PROGKER'] ?? null);
                if ($dtlProgker && (int) $dtlProgker->ID_PROGRAM_KERJA !== (int) $idProgker) {
                    $validator->errors()->add("detail.{$idx}.ID_DT_PROGKER", 'Item detail RKA tidak termasuk dalam Program Kerja yang dipilih.');
                }
            }
        });
    }

    public function messages(): array
    {
        return [
            'ID_PROGRAM_KERJA.required' => 'Program Kerja harus dipilih.',
            'TGL_FPD.required' => 'Tanggal FPD tidak boleh kosong.',
            'detail.required' => 'FPD harus memiliki minimal 1 item detail.',
            'detail.min' => 'FPD harus memiliki minimal 1 item detail.',
            'detail.*.ID_DT_PROGKER.required' => 'Item RKA harus dipilih.',
            'detail.*.ID_DT_PROGKER.exists' => 'Item RKA tidak ditemukan.',
            'detail.*.QTY.required' => 'QTY tidak boleh kosong.',
            'detail.*.QTY.min' => 'QTY minimal 1.',
            'detail.*.VOLUME.required' => 'Volume tidak boleh kosong.',
            'detail.*.VOLUME.min' => 'Volume minimal 1.',
            'detail.*.HARGA_SATUAN.required' => 'Harga satuan tidak boleh kosong.',
        ];
    }
}
