<?php

namespace App\Http\Resources;

use App\Http\Resources\KaryawanResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LogResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id_access_log' => $this->ID_ACCESS_LOG,
            'username' => $this->USERNAME,
            'start_login' => $this->START_LOGIN ? $this->START_LOGIN->toDateTimeString() : null,
            'end_login' => $this->END_LOGIN ? $this->END_LOGIN->toDateTimeString() : null,
            'role' => $this->ROLE,
            'karyawan' => new KaryawanResource($this->whenLoaded('karyawan')),
            'activities' => $this->activities ? $this->activities->map(function ($act) {
                return [
                    'id_activity_log' => $act->ID_ACTIVITY_LOG,
                    'id_access_log' => $act->ID_ACCESS_LOG,
                    'event_time' => $act->EVENT_TIME ? $act->EVENT_TIME->toDateTimeString() : null,
                    'actor_username' => $act->ACTOR_USERNAME,
                    'actor_role' => $act->ACTOR_ROLE,
                    'activity_name' => $act->ACTIVITY_NAME,
                    'related_data' => $act->RELATED_DATA,
                    'activity_description' => $act->ACTIVITY_DESCRIPTION,
                ];
            }) : [],
        ];
    }
}
