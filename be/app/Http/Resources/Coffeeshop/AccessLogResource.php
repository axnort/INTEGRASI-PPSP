<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Schema;

class AccessLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $data = [
            'id_access_log' => $this->ID_ACCESS_LOG,
            'start_login' => optional($this->START_LOGIN)->format('Y-m-d H:i:s'),
            'end_login' => optional($this->END_LOGIN)->format('Y-m-d H:i:s'),
            'username' => $this->USERNAME,
            'role' => $this->ROLE,
        ];

        if (Schema::hasColumn('access_log', 'ACCESS_STATUS')) {
            $data['access_status'] = $this->ACCESS_STATUS;
        }

        if (Schema::hasColumn('access_log', 'ACCESS_DESCRIPTION')) {
            $data['access_description'] = $this->ACCESS_DESCRIPTION;
        }

        if ($this->relationLoaded('activityLogs')) {
            $data['activity_logs'] = $this->activityLogs
                ->map(fn ($activityLog): array => [
                    'id_activity_log' => $activityLog->ID_ACTIVITY_LOG,
                    'event_time' => optional($activityLog->EVENT_TIME)->format('Y-m-d H:i:s'),
                    'activity_name' => $activityLog->ACTIVITY_NAME,
                    'related_data' => $activityLog->RELATED_DATA,
                    'activity_description' => $activityLog->ACTIVITY_DESCRIPTION,
                ])
                ->values()
                ->all();
        }

        return $data;
    }
}
