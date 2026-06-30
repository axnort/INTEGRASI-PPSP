<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\MstKelas;

class MstKelasKurikulumSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Hanya menyisakan 1 data kelas dengan NIP Karyawan 0018
        $tsvData = <<<'TSV'
1	1	X-A	0	36	0018	1
TSV;

        $lines = explode("\n", trim($tsvData));

        foreach ($lines as $line) {
            $cols = explode("\t", trim($line, "\r\n"));

            if (count($cols) < 7) continue; // Pastikan data minimal memiliki 7 kolom

            MstKelas::firstOrCreate(
                ['ID_KELAS' => $cols[0]], 
                [
                    'ID_TINGKAT'       => $cols[1] !== '' ? $cols[1] : null,
                    'KODE_KELAS'       => $cols[2] !== '' ? $cols[2] : null,
                    'IS_DELETE'        => $cols[3] !== '' ? $cols[3] : null,
                    'KUOTA_KELAS'      => $cols[4] !== '' ? $cols[4] : null,
                    'NIP_KARYAWAN'     => $cols[5] !== '' ? $cols[5] : null,
                    'ID_PROG_KEAHLIAN' => $cols[6] !== '' ? $cols[6] : null,
                ]
            );
        }
    }
}