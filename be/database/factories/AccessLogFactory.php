<?php

namespace Database\Factories;

use App\Models\AccessLog;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AccessLog>
 */
class AccessLogFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $start = fake()->dateTimeBetween('-1 days', 'now');
        $end = (clone $start)->modify('+1 hour');

        return [
            'start_login' => $start,
            'end_login' => $end,
            'username' => fake()->userName(),
            'role' => fake()->randomElement(['admin', 'karyawan']),
        ];
    }
}
