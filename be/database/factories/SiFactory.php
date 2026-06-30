<?php

namespace Database\Factories;

use App\Models\Si;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Si>
 */
class SiFactory extends Factory
{
    protected $model = Si::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'nama_si' => $this->faker->unique()->lexify('SI-????'),
            'deskripsi_si' => $this->faker->sentence(),
            'is_delete' => 0,
        ];
    }

    public function deleted(): static
    {
        return $this->state(fn (array $attributes) => [
            'is_delete' => 1,
        ]);
    }
}
