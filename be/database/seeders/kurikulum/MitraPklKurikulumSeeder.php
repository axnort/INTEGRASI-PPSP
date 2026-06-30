<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\MitraPkl;

class MitraPklKurikulumSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Hanya 3 data Mitra PKL yang dipetakan ke ID_SISWA_TETAP 1, 2, dan 3
        $tsvData = <<<'TSV'
1	Hotel Grand Mercure Yogyakarta	Aktif	Jl. Laksda Adisucipto No.38, Yogyakarta	027452000	MOU/PKL/2025/001	8	1
2	Hotel Tentrem Yogyakarta	Aktif	Jl. AM Sangaji No.72A, Yogyakarta	027452003	MOU/PKL/2025/002	6	2
3	Restoran Bale Raos Keraton	Aktif	Jl. Magangan Kulon No.1, Yogyakarta	027437310	MOU/PKL/2025/003	5	3
TSV;

        // Memecah baris menjadi array
        $lines = explode("\n", trim($tsvData));

        foreach ($lines as $line) {
            // Memecah kolom pada setiap baris berdasarkan tabulasi (\t)
            $cols = explode("\t", trim($line, "\r\n"));

            // Lewati proses jika baris kurang dari 7 kolom
            if (count($cols) < 7) continue;

            MitraPkl::firstOrCreate(
                // Kunci pencarian agar tidak ada data ganda jika dijalankan berulang
                ['ID_MITRA_PKL' => $cols[0]], 
                [
                    'NAMA_MITRA_PKL'    => $cols[1] !== '' ? $cols[1] : null,
                    'STATUS_MITRA_PKL'  => $cols[2] !== '' ? $cols[2] : null,
                    'ALAMAT_MITRA_PKL'  => $cols[3] !== '' ? $cols[3] : null,
                    'NO_TELP_MITRA_PKL' => $cols[4] !== '' ? $cols[4] : null,
                    'NO_MOU_PKL'        => $cols[5] !== '' ? $cols[5] : null,
                    'KUOTA_PKL'         => $cols[6] !== '' ? $cols[6] : null,
                    // Memasukkan ID_SISWA_TETAP (index ke-7)
                    'ID_SISWA_TETAP'    => (isset($cols[7]) && $cols[7] !== '') ? $cols[7] : null,
                ]
            );
        }
    }
}