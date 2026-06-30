<?php

namespace Database\Factories;

use App\Models\Karyawan;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;
use App\Models\Unit;

/**
 * @extends Factory<Karyawan>
 */
class KaryawanFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'id_unit' => Unit::factory(),
            'nip_karyawan' => fake()->unique()->numerify('####'),
            'nama_karyawan' => Str::limit(fake()->name(), 50, ''),
            'nama_lengkap_gelar' => Str::limit(fake()->name() . ', S.Kom', 50, ''),
            'golongan_karyawan' => fake()->randomElement([
                'IIIA', 'IIIB', 'IIIC', 'IVA', 'IVB'
            ]),
            'jabatan_fungsional' => fake()->randomElement([
                'Staff',
                'Supervisor',
                'Manager',
                'Direktur'
            ]),
            'tgl_masuk' => fake()->date(),
            'status_kepegawaian' => fake()->randomElement([
                'Tetap',
                'Kontrak',
                'Honorer'
            ]),
            'nik_karyawan' => fake()->numerify('################'), // 16
            'tempat_lahir_karyawan' => Str::limit(fake()->city(), 100, ''),
            'gender_karyawan' => fake()->randomElement(['L', 'P']),
            'tgl_lahir_karyawan' => fake()->date(),
            'alamat_karyawan' => Str::limit(fake()->address(), 255, ''),
            'no_hp_karyawan' => Str::limit(fake()->phoneNumber(), 15, ''),
            'email_karyawan' => Str::limit(fake()->unique()->safeEmail(), 100, ''),
            'password_karyawan' => 'password', // auto hash
            'pendidikan_terakhir_karyawan' => fake()->randomElement([
                'SMA', 'D3', 'S1', 'S2', 'S3'
            ]),
            'prodi_karyawan' => Str::limit(fake()->word(), 100, ''),
            'sertifikat_pendidik' => fake()->randomElement(['Ya', 'Tidak']),
            'link_foto_karyawan' => Str::limit(fake()->imageUrl(), 100, ''),
            'is_delete' => 0,
        ];
    }
}
