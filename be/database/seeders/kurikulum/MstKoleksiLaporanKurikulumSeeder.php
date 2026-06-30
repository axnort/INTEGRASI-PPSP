<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\MstKoleksiLaporan;

class MstKoleksiLaporanKurikulumSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $dataLaporan = [
            ['ID_MST_LAPORAN' => 1, 'ID_PKL_SISWA' => 1, 'IS_DELETE' => 0],
            ['ID_MST_LAPORAN' => 2, 'ID_PKL_SISWA' => 2, 'IS_DELETE' => 0],
            ['ID_MST_LAPORAN' => 3, 'ID_PKL_SISWA' => 3, 'IS_DELETE' => 1],
            ['ID_MST_LAPORAN' => 4, 'ID_PKL_SISWA' => 4, 'IS_DELETE' => 0],
            ['ID_MST_LAPORAN' => 5, 'ID_PKL_SISWA' => 5, 'IS_DELETE' => 0],
        ];

        foreach ($dataLaporan as $laporan) {
            MstKoleksiLaporan::firstOrCreate(
                // Kunci pencarian agar data tidak ganda jika dijalankan berulang
                ['ID_MST_LAPORAN' => $laporan['ID_MST_LAPORAN']],
                $laporan
            );
        }
    }
}