<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\TrRapor;

class TrRaporKurikulumSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Data nilai rapor disesuaikan untuk ID_SISWA_KELAS 1, 2, dan 3
        $tsvData = <<<'TSV'
1	1	MP001	70.08
2	1	MP002	70.55
3	1	MP003	68.44
4	2	MP001	74.24
5	2	MP002	72.06
6	2	MP003	72.96
7	3	MP001	78.52
8	3	MP002	79.78
9	3	MP003	80.92
TSV;

        $lines = explode("\n", trim($tsvData));

        foreach ($lines as $line) {
            $cols = explode("\t", trim($line, "\r\n"));

            if (count($cols) < 4) continue; // Pastikan data minimal memiliki 4 kolom

            TrRapor::firstOrCreate(
                ['ID_TR_RAPOR' => $cols[0]], 
                [
                    'ID_SISWA_KELAS'    => $cols[1] !== '' ? $cols[1] : null,
                    'KODE_MAPEL'        => $cols[2] !== '' ? $cols[2] : null,
                    'NILAI_AKHIR_MAPEL' => $cols[3] !== '' ? $cols[3] : null,
                ]
            );
        }
    }
}