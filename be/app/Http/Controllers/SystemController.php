<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class SystemController extends Controller
{
    public function getStats(): JsonResponse
    {
        // Get activity counts for the last 60 minutes, grouped by minute
        $now = Carbon::now();
        $startTime = $now->copy()->subMinutes(60);

        $stats = ActivityLog::where('event_time', '>=', $startTime)
            ->select(DB::raw('DATE_FORMAT(event_time, "%H:%i") as minute'), DB::raw('count(*) as total'))
            ->groupBy('minute')
            ->orderBy('minute', 'asc')
            ->get();

        // Fill in missing minutes with 0
        $data = [];
        for ($i = 60; $i >= 0; $i--) {
            $time = $now->copy()->subMinutes($i)->format('H:i');
            $found = $stats->firstWhere('minute', $time);
            $data[] = [
                'time' => $time,
                'requests' => $found ? $found->total : 0
            ];
        }

        return response()->json([
            'status' => 'success',
            'data' => $data,
            'current_time' => $now->toDateTimeString(),
            'total_all_time' => ActivityLog::count()
        ]);
    }
}
