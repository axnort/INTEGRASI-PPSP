<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class JurnalGuruResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $statusParts = explode('#', $this->STATUS_JURNAL_MENGAJAR ?? '');
        $status = $statusParts[0];
        $catatan = $statusParts[1] ?? null;

        return [
            'id_jurnal_mengajar' => $this->ID_JURNAL_MENGAJAR,
            'nip_karyawan' => $this->NIP_KARYAWAN,
            'ketugasan_guru' => $this->KETUGASAN_GURU,
            'minggu_ke' => $this->MINGGU_KE,
            'tgl_penyerahan' => $this->TGL_PENYERAHAN,
            'nip_validator_pengajaran' => $this->NIP_VALIDATOR_PENGAJARAN,
            'status_jurnal_mengajar' => $status,
            'catatan_validasi' => $catatan,
            // Relations
            'guru' => new KaryawanResource($this->whenLoaded('guru')),
            'validator' => new KaryawanResource($this->whenLoaded('validator')),
            'detail_jurnal' => $this->whenLoaded('detailJurnal', function () {
                return $this->detailJurnal->map(function ($detail) {
                    return [
                        'id_dt_jurnal_guru' => $detail->ID_DT_JURNAL_GURU,
                        'id_jurnal_mengajar' => $detail->ID_JURNAL_MENGAJAR,
                        'id_lesson_plan' => $detail->ID_LESSON_PLAN,
                        'lesson_plan' => $detail->relationLoaded('lessonPlan') && $detail->lessonPlan ? new LessonPlanResource($detail->lessonPlan) : null,
                        'dt_tgl_jurnal_guru' => $detail->DT_TGL_JURNAL_GURU,
                        'dt_waktu_mulai_guru' => $detail->DT_WAKTU_MULAI_GURU,
                        'dt_waktu_selesai_guru' => $detail->DT_WAKTU_SELESAI_GURU,
                        'dt_kegiatan_guru' => $detail->DT_KEGIATAN_GURU,
                        'dt_indikator_guru' => $detail->DT_INDIKATOR_GURU,
                        'dt_target_guru' => $detail->DT_TARGET_GURU,
                        'dt_kendala_guru' => $detail->DT_KENDALA_GURU,
                        'dt_solusi_guru' => $detail->DT_SOLUSI_GURU,
                        'dt_ket_guru' => $detail->DT_KET_GURU,
                    ];
                });
            }),
        ];
    }
}
