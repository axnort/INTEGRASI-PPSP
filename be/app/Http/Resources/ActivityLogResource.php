<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ActivityLogResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id_activity_log' => $this->ID_ACTIVITY_LOG,
            'id_access_log' => $this->ID_ACCESS_LOG,
            'event_time' => $this->EVENT_TIME ? $this->EVENT_TIME->toDateTimeString() : null,
            'actor_username' => $this->ACTOR_USERNAME,
            'actor_role' => $this->ACTOR_ROLE,
            'activity_name' => $this->ACTIVITY_NAME,
            'related_data' => $this->RELATED_DATA,
            'activity_description' => $this->ACTIVITY_DESCRIPTION,
        ];
    }
}
