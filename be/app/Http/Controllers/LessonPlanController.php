<?php

namespace App\Http\Controllers;

use App\Responses\ApiResponse;
use App\Services\LessonPlanService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

use App\Http\Resources\LessonPlanResource;

class LessonPlanController extends Controller
{
    protected LessonPlanService $lessonPlanService;

    public function __construct(LessonPlanService $lessonPlanService)
    {
        $this->lessonPlanService = $lessonPlanService;
    }

    public function index(Request $request): JsonResponse
    {
        $tanggal = $request->query('tanggal');

        if ($tanggal) {
            $timestamp = strtotime($tanggal);
            if (!$timestamp) {
                return ApiResponse::error('Format tanggal tidak valid. Gunakan format YYYY-MM-DD.', 422);
            }
            $tanggal = date('Y-m-d', $timestamp);
        }

        $data = $this->lessonPlanService->getLessonPlans($tanggal ?: null);

        return ApiResponse::success(LessonPlanResource::collection($data), 'Data lesson plan berhasil diambil');
    }
}
