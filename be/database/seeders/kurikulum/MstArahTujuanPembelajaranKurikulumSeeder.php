<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\MstArahTujuanPembelajaran;

class MstArahTujuanPembelajaranKurikulumSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Data disesuaikan menjadi 5 baris untuk 5 Guru Mapel (ID 1-5)
        $tsvData = <<<'TSV'
1	1	1	Memahami konsep dasar kesehatan dan keselamatan kerja di sekolah dan industri	0
2	2	2	Menjelaskan prosedur keselamatan kerja saat praktik	0
3	3	3	Menggunakan alat pelindung diri sesuai standar praktik	0
4	4	4	Mempraktikkan penggunaan alat pemadam kebakaran sederhana	0
5	5	5	Menjaga kebersihan diri sebelum dan sesudah praktik	0
TSV;

        // Memecah data berdasarkan baris baru (\n)
        $lines = explode("\n", trim($tsvData));

        foreach ($lines as $line) {
            // Memecah setiap baris berdasarkan tab (\t)
            $cols = explode("\t", trim($line, "\r\n"));

            // Lewati jika kolom kurang dari 5 (menghindari error dari baris kosong)
            if (count($cols) < 5) continue;

            MstArahTujuanPembelajaran::firstOrCreate(
                // Kunci pencarian agar data tidak duplikat
                ['ID_ATP' => $cols[0]], 
                [
                    'ID_TUJUAN_PEMB' => $cols[1] !== '' ? $cols[1] : null,
                    'ID_GURU_MAPEL'  => $cols[2] !== '' ? $cols[2] : null,
                    'DESKRIPSI_ATP'  => $cols[3] !== '' ? $cols[3] : null,
                    'IS_DELETE'      => $cols[4] !== '' ? $cols[4] : null,
                ]
            );
        }
    }
}