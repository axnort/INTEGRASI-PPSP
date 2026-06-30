<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LessonPlanResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id_lesson_plan' => $this->ID_LESSON_PLAN,
            'tgl_mulai_lesson_plan' => $this->TGL_MULAI_LESSON_PLAN,
            'tgl_selesai_lesson_plan' => $this->TGL_SELESAI_LESSON_PLAN,
            'materi_pelajaran' => $this->MATERI_PELAJARAN,
            'status_lesson_plan' => $this->STATUS_LESSON_PLAN,
            'nip_validator_lesson_plan' => $this->NIP_VALIDATOR_LESSON_PLAN,
            'mapel' => $this->whenLoaded('mapel'),
            'kelas' => $this->whenLoaded('kelas'),
        ];
    }
}
