<?php

namespace App\Http\Resources\Coffeeshop;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ActivityLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_activity_log' => $this->ID_ACTIVITY_LOG,
            'id_access_log' => $this->ID_ACCESS_LOG,
            'event_time' => optional($this->EVENT_TIME)->format('Y-m-d H:i:s'),
            'actor_username' => $this->ACTOR_USERNAME,
            'actor_role' => $this->ACTOR_ROLE,
            'activity_name' => $this->ACTIVITY_NAME,
            'related_data' => $this->RELATED_DATA,
            'activity_description' => $this->ACTIVITY_DESCRIPTION,
            'access_log' => $this->relationLoaded('accessLog') && $this->accessLog !== null
                ? [
                    'id_access_log' => $this->accessLog->ID_ACCESS_LOG,
                    'username' => $this->accessLog->USERNAME,
                    'role' => $this->accessLog->ROLE,
                    'start_login' => optional($this->accessLog->START_LOGIN)->format('Y-m-d H:i:s'),
                    'end_login' => optional($this->accessLog->END_LOGIN)->format('Y-m-d H:i:s'),
                ]
                : null,
        ];
    }
}
