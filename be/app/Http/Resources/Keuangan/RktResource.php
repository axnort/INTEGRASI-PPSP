<?php

namespace App\Http\Resources\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RktResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_PROGRAM_KERJA' => $this->ID_PROGRAM_KERJA,
            'ID_TA_ANGGARAN' => $this->ID_TA_ANGGARAN,
            'ID_UNIT' => $this->ID_UNIT,
            'ID_TAN' => $this->ID_TAN,
            'ID_MASTER_COA' => $this->ID_MASTER_COA,
            'ID_KEGIATAN' => $this->ID_KEGIATAN,
            'PROGRAM_KERJA' => $this->PROGRAM_KERJA,
            'INDIKATOR' => $this->INDIKATOR,
            'SASARAN' => $this->SASARAN,
            'NIP_PENANGGUNG_JAWAB' => $this->NIP_PENANGGUNG_JAWAB,
            'WAKTU_AWAL' => $this->WAKTU_AWAL,
            'WAKTU_AKHIR' => $this->WAKTU_AKHIR,
            'TOTAL_PROGKER' => (float) $this->TOTAL_PROGKER,
            'SISA_PAGU' => (float) $this->TOTAL_PROGKER - (float) $this->resource->detailProgramKerjas()->sum('NOMINAL'),
            'KELUARAN_PROGKER' => $this->KELUARAN_PROGKER,
            'NIP_VALIDATOR_PROGKER' => $this->NIP_VALIDATOR_PROGKER,
            'IS_DELETE' => (int) ($this->IS_DELETE ?? 0),
            'STATUS' => $this->status,
            'CAN_ADD_EVALUASI' => $this->computeCanAddEvaluasi(),
            'TAHUN_ANGGARAN' => optional($this->tahunAnggaran)->DESKRIPSI_TAHUN_ANGGARAN,
            'NAMA_UNIT' => optional($this->unit)->NAMA_UNIT,
            'TAHUN_AJARAN' => optional($this->tahunAjaran)->DESKRIPSI_TAN,
            'KODE_COA' => optional($this->coa)->KODE_COA,
            'NAMA_COA' => optional($this->coa)->DESKRIPSI_COA,
            'SNP' => optional(optional($this->kegiatan)->parent)->DESKRIPSI_KEGIATAN
                ?: optional($this->kegiatan)->DESKRIPSI_KEGIATAN,
            'NAMA_KEGIATAN' => optional($this->kegiatan)->DESKRIPSI_KEGIATAN,
            'NAMA_PENANGGUNG_JAWAB' => optional($this->penanggungJawab)->NAMA_LENGKAP_GELAR
                ?: optional($this->penanggungJawab)->NAMA_KARYAWAN,
            'VERIFIED_RKT_BY' => $this->whenLoaded('validatorProgramKerja', function () {
                if (!$this->validatorProgramKerja) {
                    return null;
                }

                return [
                    'NIP' => $this->NIP_VALIDATOR_PROGKER,
                    'NAMA' => $this->validatorProgramKerja->NAMA_LENGKAP_GELAR
                        ?? $this->validatorProgramKerja->NAMA_KARYAWAN,
                    'JABATAN' => $this->validatorProgramKerja->currentJabatan?->jabatan?->DESKRIPSI_JABATAN,
                ];
            }),
            'VERIFIED_BY' => $this->whenLoaded('fpdAnggarans', function () {
                $fpd = $this->fpdAnggarans->first(fn ($f) => $f->NIP_VALIDATOR_FPD !== null);

                if (!$fpd?->NIP_VALIDATOR_FPD || !$fpd->validator) {
                    return null;
                }

                return [
                    'NIP' => $fpd->NIP_VALIDATOR_FPD,
                    'NAMA' => $fpd->validator->NAMA_LENGKAP_GELAR ?? $fpd->validator->NAMA_KARYAWAN,
                    'JABATAN' => $fpd->validator->currentJabatan?->jabatan?->DESKRIPSI_JABATAN,
                ];
            }),
        ];
    }

    /**
     * Check if this program kerja is eligible to have evaluasi added.
     * Mirrors EvaluasiRktController::getProgramKerjaVerificationErrors.
     */
    private function computeCanAddEvaluasi(): bool
    {
        // Must have RKA (detail program kerja)
        if (!$this->resource->detailProgramKerjas()->exists()) {
            return false;
        }

        // Must have at least one validated FPD
        if (!$this->resource->fpdAnggarans()->whereNotNull('NIP_VALIDATOR_FPD')->exists()) {
            return false;
        }

        // Must have FPD approved by Kepala Sekolah (ID_JABATAN = 1)
        if (!$this->resource->fpdAnggarans()
            ->whereNotNull('NIP_VALIDATOR_FPD')
            ->whereHas('validator.currentJabatan', fn ($j) => $j->where('ID_JABATAN', 1))
            ->exists()) {
            return false;
        }

        // Must NOT already have a verified evaluation
        if ($this->resource->trPms()->whereNotNull('NIP_VALIDATOR_PM')->exists()) {
            return false;
        }

        return true;
    }
}
