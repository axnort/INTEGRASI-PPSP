<?php

namespace Database\Seeders;

use Database\Seeders\kurikulum\GuruMapelKurikulumSeeder;
use Database\Seeders\kurikulum\TrJadwalKurikulumSeeder;
use Database\Seeders\kurikulum\TrLessonPlanKurikulumSeeder;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {

        $this->call([
            \Database\Seeders\SDM\MenuSeeder::class,
            \Database\Seeders\SDM\KaryawanSeeder::class,
            \Database\Seeders\SDM\MasterDataSeeder::class,
            \Database\Seeders\SDM\PresensiIzinSeeder::class,
            \Database\Seeders\SDM\JadwalLessonPlanSeeder::class,
            \Database\Seeders\SDM\JurnalSeeder::class,
            \Database\Seeders\SDM\EvaluasiMandiriSeeder::class,
            \Database\Seeders\SDM\PkgSeeder::class,
            \Database\Seeders\SDM\PengembanganSeeder::class,
        ]);
    }
}
