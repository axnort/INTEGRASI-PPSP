<?php

namespace Database\Factories;

use App\Models\AccessLog;
use App\Models\ActivityLog;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ActivityLog>
 */
class ActivityLogFactory extends Factory
{
    protected $model = ActivityLog::class;

    public function definition(): array
    {
        return [
            'id_access_log' => AccessLog::factory(),

            'event_time' => fake()->dateTime(),

            'actor_username' => fake()->userName(),
            'actor_role' => fake()->randomElement(['admin', 'karyawan']),

            'activity_name' => fake()->randomElement([
                'LOGIN',
                'LOGOUT',
                'CREATE_KARYAWAN',
                'UPDATE_KARYAWAN',
                'DELETE_KARYAWAN'
            ]),

            'related_data' => fake()->word(),

            'activity_description' => fake()->sentence(),
        ];
    }
}
