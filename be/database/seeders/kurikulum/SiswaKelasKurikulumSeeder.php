<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\SiswaKelas; 

class SiswaKelasKurikulumSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Data: ID_SISWA_KELAS, ID_SISWA_TETAP (1, 2, 3), ID_KELAS (1), KODE_TA (15)
        $tsvData = <<<'TSV'
1	1	1	15
2	2	1	15
3	3	1	15
TSV;

        $lines = explode("\n", trim($tsvData));

        foreach ($lines as $line) {
            $cols = explode("\t", trim($line, "\r\n"));

            if (count($cols) < 4) continue;

            SiswaKelas::firstOrCreate(
                ['ID_SISWA_KELAS' => $cols[0]], 
                [
                    'ID_SISWA_TETAP' => $cols[1] !== '' ? $cols[1] : null,
                    'ID_KELAS'       => $cols[2] !== '' ? $cols[2] : null,
                    'KODE_TA'        => $cols[3] !== '' ? $cols[3] : null,
                ]
            );
        }
    }
}