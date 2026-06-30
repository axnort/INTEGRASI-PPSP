<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TrLessonPlanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_LESSON_PLAN' => $this->ID_LESSON_PLAN,
            'ID_ATP' => $this->ID_ATP,
            'KODE_MAPEL' => $this->KODE_MAPEL,
            'ID_KELAS' => $this->ID_KELAS,
            'TGL_MULAI_LESSON_PLAN' => $this->TGL_MULAI_LESSON_PLAN,
            'TGL_SELESAI_LESSON_PLAN' => $this->TGL_SELESAI_LESSON_PLAN,
            'MATERI_PELAJARAN' => $this->MATERI_PELAJARAN,
            'STATUS_LESSON_PLAN' => $this->STATUS_LESSON_PLAN,
            'NIP_VALIDATOR_LESSON_PLAN' => $this->NIP_VALIDATOR_LESSON_PLAN,
            'atp' => $this->whenLoaded('atp'),
            'mapel' => $this->whenLoaded('mapel'),
            'kelas' => $this->whenLoaded('kelas'),
            'validator' => $this->whenLoaded('validator'),
        ];
    }
}
