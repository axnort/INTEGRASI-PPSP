<?php

namespace Database\Factories;

use App\Models\Karyawan;
use App\Models\TrJadwal;
use Illuminate\Database\Eloquent\Factories\Factory;

class TrJadwalFactory extends Factory
{
    protected $model = TrJadwal::class;

    public function definition(): array
    {
        $tanggal = $this->faker->dateTimeBetween('-1 month', '+1 month');

        return [
            'hari_jadwal' => $tanggal->format('l'),
            'tgl_jadwal' => $tanggal,
            'jam_mulai_mapel' => '07:00:00',
            'jam_selesai_mapel' => '08:30:00',

            'nip_karyawan' => Karyawan::query()
                ->inRandomOrder()
                ->value('nip_karyawan'),
        ];
    }
}