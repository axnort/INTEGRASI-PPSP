<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TrPmResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_PM'           => $this->ID_PM,
            'ID_PROGRAM_KERJA' => $this->ID_PROGRAM_KERJA,
            'ID_REF_PM'       => $this->ID_REF_PM,
            'TGL_PM'          => $this->TGL_PM,
            'DESKRIPSI_TR_PM' => $this->DESKRIPSI_TR_PM,
            'NIP_VALIDATOR_PM' => $this->NIP_VALIDATOR_PM,
            'IS_VERIFIED' => !empty($this->NIP_VALIDATOR_PM),
            'CAN_VERIFY' => $this->computeCanVerify(),
            'VERIFICATION_ERRORS' => $this->computeVerificationErrors(),

            'PROGRAM_KERJA' => $this->when($this->relationLoaded('programKerja') && $this->programKerja, [
                'ID_PROGRAM_KERJA'  => optional($this->programKerja)->ID_PROGRAM_KERJA,
                'PROGRAM_KERJA'     => optional($this->programKerja)->PROGRAM_KERJA,
                'INDIKATOR'         => optional($this->programKerja)->INDIKATOR,
                'SASARAN'           => optional($this->programKerja)->SASARAN,
                'WAKTU_AWAL'        => optional($this->programKerja)->WAKTU_AWAL,
                'WAKTU_AKHIR'       => optional($this->programKerja)->WAKTU_AKHIR,
                'KELUARAN_PROGKER'  => optional($this->programKerja)->KELUARAN_PROGKER,
            ]),

            'ref_pm' => $this->when($this->relationLoaded('refPm') && $this->refPm, [
                'ID_REF_PM'     => optional($this->refPm)->ID_REF_PM,
                'NAMA_PM'       => optional($this->refPm)->NAMA_PM,
                'DESKRIPSI_PM'  => optional($this->refPm)->DESKRIPSI_PM,
                'PARENT' => $this->when(
                    $this->relationLoaded('refPm') &&
                    optional($this->refPm)->relationLoaded('parent') &&
                    $this->refPm?->parent,
                    [
                        'ID_REF_PM'    => optional($this->refPm?->parent)->ID_REF_PM,
                        'NAMA_PM'      => optional($this->refPm?->parent)->NAMA_PM,
                        'DESKRIPSI_PM' => optional($this->refPm?->parent)->DESKRIPSI_PM,
                    ]
                ),
            ]),

            'VALIDATOR' => $this->when($this->relationLoaded('validator') && $this->validator, [
                'NIP_KARYAWAN' => optional($this->validator)->NIP_KARYAWAN,
                'NAMA_KARYAWAN' => optional($this->validator)->NAMA_KARYAWAN,
            ]),
        ];
    }

    /**
     * Check if this evaluasi can be verified.
     * Mirrors EvaluasiRktController::getVerificationErrors logic.
     */
    private function computeCanVerify(): bool
    {
        if (!empty($this->NIP_VALIDATOR_PM)) {
            return false;
        }

        return empty($this->computeVerificationErrors());
    }

    /**
     * Compute verification errors for this evaluasi.
     * Returns empty array when verification is allowed.
     */
    private function computeVerificationErrors(): array
    {
        if (!empty($this->NIP_VALIDATOR_PM)) {
            return [];
        }

        $errors = [];

        // Check TrPm-level fields
        if (empty(trim((string) $this->DESKRIPSI_TR_PM))) {
            $errors[] = 'Koreksi/tanggapan evaluasi belum tercatat.';
        }

        if (empty($this->ID_REF_PM)) {
            $errors[] = 'Referensi PM belum dipilih.';
        }

        // Check program kerja-level prerequisites
        $progker = $this->relationLoaded('programKerja') ? $this->programKerja : null;

        if ($progker) {
            if (!$progker->detailProgramKerjas()->exists()) {
                $errors[] = 'Realisasi anggaran belum ada.';
            }

            if (!$progker->fpdAnggarans()->whereNotNull('NIP_VALIDATOR_FPD')->exists()) {
                $errors[] = 'LPJ belum selesai karena belum ada FPD yang divalidasi.';
            }

            if (!$progker->fpdAnggarans()
                ->whereNotNull('NIP_VALIDATOR_FPD')
                ->whereHas('validator.currentJabatan', fn ($j) => $j->where('ID_JABATAN', 1))
                ->exists()) {
                $errors[] = 'FPD belum disetujui oleh Kepala Sekolah.';
            }
        }

        return $errors;
    }
}