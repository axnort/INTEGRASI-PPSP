<?php

namespace Database\Factories;

use App\Models\Jabatan;
use App\Models\JabatanStr;
use App\Models\Karyawan;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Jabatan>
 */
class JabatanFactory extends Factory
{
    protected $model = Jabatan::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'id_tr_jabatan' => $this->faker->unique()->numberBetween(1, 10000),
            // Mengambil ID dari factory lain secara otomatis
            'id_jabatan' => JabatanStr::factory(),
            'nip_karyawan' => Karyawan::factory(),

            'tgl_mulai_jabatan' => $this->faker->date(),
            'tgl_selesai_jabatan' => $this->faker->dateTimeBetween('now', '+5 years')->format('Y-m-d'),
            'no_sk_jabatan' => 'SK/' . $this->faker->bothify('??/####/2026'),
        ];
    }
}
