<?php

namespace App\Services\Impl;

use App\Models\Kurikulum\TrLessonPlan;
use App\Services\LessonPlanService;

class LessonPlanServiceImpl implements LessonPlanService
{
    public function getLessonPlans(?string $tanggal = null)
    {
        $query = TrLessonPlan::query();

        if ($tanggal) {
            // Filter lesson plans whose range covers the given date
            $query->whereDate('TGL_MULAI_LESSON_PLAN', '<=', $tanggal)
                  ->whereDate('TGL_SELESAI_LESSON_PLAN', '>=', $tanggal);
        }

        return $query->orderBy('TGL_MULAI_LESSON_PLAN', 'desc')->get();
    }

    public function getInvalidIds(\Illuminate\Support\Collection $ids, string $tanggal): \Illuminate\Support\Collection
    {
        $validIds = TrLessonPlan::whereDate('TGL_MULAI_LESSON_PLAN', '<=', $tanggal)
            ->whereDate('TGL_SELESAI_LESSON_PLAN', '>=', $tanggal)
            ->whereIn('ID_LESSON_PLAN', $ids)
            ->pluck('ID_LESSON_PLAN');

        return $ids->diff($validIds)->values();
    }
}
