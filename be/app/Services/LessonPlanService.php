<?php

namespace App\Services;

interface LessonPlanService
{
    /**
     * Fetch lesson plans, optionally filtered by a date within the lesson plan range.
     * @param string|null $tanggal Date in Y-m-d format
     * @return \Illuminate\Database\Eloquent\Collection|array
     */
    public function getLessonPlans(?string $tanggal = null);

    /**
     * Get IDs from the given list that are NOT valid for the given date.
     * @param \Illuminate\Support\Collection $ids
     * @param string $tanggal Date in Y-m-d format
     * @return \Illuminate\Support\Collection
     */
    public function getInvalidIds(\Illuminate\Support\Collection $ids, string $tanggal): \Illuminate\Support\Collection;
}
