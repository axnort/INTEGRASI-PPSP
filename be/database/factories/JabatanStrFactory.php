<?php

namespace Database\Factories;

use App\Models\JabatanStr;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<JabatanStr>
 */
class JabatanStrFactory extends Factory
{
    protected $model = JabatanStr::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            // Menggunakan id unik agar tidak bentrok saat seeder
            'id_jabatan' => $this->faker->unique()->numberBetween(100, 999),
            'deskripsi_jabatan' => $this->faker->jobTitle(),
            // Mengisi BLOB dengan nilai string "1"
            'is_valid_jabatan' => 1,
        ];
    }
}
