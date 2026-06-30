<?php

namespace Database\Factories;

use App\Models\SI;
use App\Models\SiMenu;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<SiMenu>
 */
class SiMenuFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'nama_menu'      => $this->faker->unique()->lexify('Menu-????'),
            'deskripsi_menu' => $this->faker->sentence(5),
            'is_delete'      => 0, // Mengisi binary dengan 0 (false)

            // Otomatis membuatkan entri di mst_si jika id_si tidak di-override
            'id_si'          => SI::factory(),
        ];
    }

    public function deleted(): static
    {
        return $this->state(fn (array $attributes) => [
            'is_delete' => 1,
        ]);
    }
}
