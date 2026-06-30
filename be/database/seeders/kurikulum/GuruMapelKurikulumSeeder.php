<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\GuruMapel; 

class GuruMapelKurikulumSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Data Guru Mapel dengan NIP singkat sesuai gambar kedua
        $tsvData = <<<'TSV'
1	0005	MP001
2	0006	MP002
3	0007	MP003
4	0008	MP004
5	0009	MP005
TSV;

        // Memecah data berdasarkan baris baru (\n)
        $lines = explode("\n", trim($tsvData));

        foreach ($lines as $line) {
            // Memecah setiap baris berdasarkan tab (\t)
            $cols = explode("\t", trim($line, "\r\n"));

            // Lewati jika jumlah kolom tidak sesuai (mencegah error dari baris kosong)
            if (count($cols) < 3) continue;

            GuruMapel::firstOrCreate(
                // Kunci utama agar tidak terjadi data ganda
                ['ID_GURU_MAPEL' => $cols[0]], 
                [
                    'NIP_KARYAWAN' => $cols[1],
                    'KODE_MAPEL'   => $cols[2],
                ]
            );
        }
    }
}