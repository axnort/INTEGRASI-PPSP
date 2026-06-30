<?php

namespace App\Http\Requests\Keuangan;

use App\Models\Keuangan\DtlFpd;
use App\Models\Keuangan\DtlProgramKerja;
use App\Models\Keuangan\FpdAnggaran;
use App\Models\Keuangan\MstProgramKerja;
use Illuminate\Foundation\Http\FormRequest;

class UpdateFpdRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'ID_PROGRAM_KERJA' => [
                'sometimes',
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

                    if ($progker->trPms()->exists()) {
                        $fail('Program Kerja sudah dievaluasi (Penjaminan Mutu). Tidak dapat mengubah FPD untuk program kerja yang sudah ditutup.');
                    }
                },
            ],
            'TGL_FPD' => ['sometimes', 'required', 'date'],
            'detail' => ['sometimes', 'required', 'array', 'min:1'],
            'detail.*.ID_DT_FPD' => ['nullable', 'integer', 'exists:dtl_fpd,ID_DT_FPD'],
            'detail.*.ID_DT_PROGKER' => ['required_with:detail', 'integer', 'exists:dtl_program_kerja,ID_DT_PROGKER'],
            'detail.*.QTY' => ['required_with:detail', 'integer', 'min:1'],
            'detail.*.VOLUME' => ['required_with:detail', 'integer', 'min:1'],
            'detail.*.HARGA_SATUAN' => ['required_with:detail', 'numeric', 'min:0'],
            'detail.*.SATUAN' => ['nullable', 'string', 'max:10'],
            'detail.*.LINK_BUKTI_NOTA_FPD' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $detail = $this->input('detail');
            $currentFpdId = $this->route('id') ?? $this->route('fpd');
            $currentFpd = $currentFpdId ? FpdAnggaran::find($currentFpdId) : null;
            $incomingProgker = $this->input('ID_PROGRAM_KERJA');

            if ($incomingProgker && $currentFpd && (int) $incomingProgker !== (int) $currentFpd->ID_PROGRAM_KERJA && empty($detail)) {
                $validator->errors()->add('detail', 'Detail FPD wajib dikirim saat mengubah Program Kerja.');
                return;
            }

            if (empty($detail)) {
                return;
            }

            $idProgker = $incomingProgker ?: $currentFpd?->ID_PROGRAM_KERJA;

            if (!$idProgker) {
                return;
            }

            $progker = MstProgramKerja::find($idProgker);
            if (!$progker) {
                return;
            }

            if ($progker->trPms()->exists()) {
                $validator->errors()->add(
                    'ID_PROGRAM_KERJA',
                    'Program Kerja sudah dievaluasi (Penjaminan Mutu). Tidak dapat mengubah FPD untuk program kerja yang sudah ditutup.'
                );
                return;
            }

            $detailIds = collect($detail)
                ->pluck('ID_DT_FPD')
                ->filter(fn($id) => !is_null($id))
                ->values();

            if ($detailIds->count() !== $detailIds->unique()->count()) {
                $validator->errors()->add('detail', 'ID detail FPD tidak boleh duplikat dalam satu payload.');
            }

            if ($detailIds->isNotEmpty()) {
                $validOwnedIds = DtlFpd::where('ID_FPD', $currentFpdId)
                    ->whereIn('ID_DT_FPD', $detailIds)
                    ->pluck('ID_DT_FPD')
                    ->map(fn($id) => (int) $id)
                    ->all();

                foreach ($detail as $idx => $item) {
                    if (!empty($item['ID_DT_FPD']) && !in_array((int) $item['ID_DT_FPD'], $validOwnedIds, true)) {
                        $validator->errors()->add("detail.{$idx}.ID_DT_FPD", 'Detail FPD tidak milik FPD yang sedang diubah.');
                    }
                }
            }

            $totalFpd = collect($detail)->sum(function ($item) {
                return (int) ($item['QTY'] ?? 0) * (int) ($item['VOLUME'] ?? 0) * (float) ($item['HARGA_SATUAN'] ?? 0);
            });

            $pagu = (float) $progker->TOTAL_PROGKER;

            $terpakaiSebelumnya = FpdAnggaran::where('ID_PROGRAM_KERJA', $idProgker)
                ->when($currentFpdId, fn($q) => $q->where('ID_FPD', '!=', $currentFpdId))
                ->sum('NOMINAL_FPD');

            $sisaPagu = $pagu - $terpakaiSebelumnya;

            if ($totalFpd > $sisaPagu) {
                $validator->errors()->add(
                    'NOMINAL_FPD',
                    sprintf(
                        'Total FPD (Rp %s) melebihi sisa pagu Program Kerja (Rp %s).',
                        number_format($totalFpd, 0, ',', '.'),
                        number_format($sisaPagu, 0, ',', '.')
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
            'detail.min' => 'FPD harus memiliki minimal 1 item detail.',
        ];
    }
}
