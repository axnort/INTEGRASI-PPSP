<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\MstProta;

class MstProtaKurikulumSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Data disesuaikan menjadi 5 baris (ID_ATP 1-5 & KODE_MAPEL MP001-MP005) dengan NIP Validator 0003
        $tsvData = <<<'TSV'
1	1	MP001	Pendidikan Agama dan Budi Pekerti	Iman, Taqwa, dan Akhlak Mulia dalam Kehidupan Sehari-hari	18.0	2025/2026	0003	Terverifikasi	0
2	2	MP001	Pendidikan Agama dan Budi Pekerti	Toleransi dan Kerukunan Antar Umat Beragama	18.0	2025/2026	0003	Terverifikasi	0
3	3	MP003	Bahasa Indonesia	Teks Laporan Hasil Observasi dan Struktur Kebahasaan	24.0	2025/2026	0003	Terverifikasi	0
4	4	MP003	Bahasa Indonesia	Teks Eksposisi dan Argumentasi dalam Komunikasi Ilmiah	24.0	2025/2026	0003	Terverifikasi	0
5	5	MP003	Bahasa Indonesia	Teks Narasi dan Teknik Penulisan Kreatif	20.0	2025/2026	0003	Terverifikasi	0
TSV;

        $lines = explode("\n", trim($tsvData));

        foreach ($lines as $line) {
            $cols = explode("\t", trim($line, "\r\n"));

            if (count($cols) < 10) continue; // Pastikan data minimal memiliki 10 kolom

            MstProta::firstOrCreate(
                ['ID_PROTA' => $cols[0]], 
                [
                    'ID_ATP'              => $cols[1] !== '' ? $cols[1] : null,
                    'KODE_MAPEL'          => $cols[2] !== '' ? $cols[2] : null,
                    'NAMA_MAPEL'          => $cols[3] !== '' ? $cols[3] : null,
                    'POKOK_MATERI'        => $cols[4] !== '' ? $cols[4] : null,
                    'ALOKASI_JP'          => $cols[5] !== '' ? $cols[5] : null,
                    'ALOKASI_TA'          => $cols[6] !== '' ? $cols[6] : null,
                    'NIP_VALIDATOR_PROTA' => $cols[7] !== '' ? $cols[7] : null,
                    'STATUS_PROTA'        => $cols[8] !== '' ? $cols[8] : null,
                    'IS_DELETE'           => $cols[9] !== '' ? $cols[9] : null,
                ]
            );
        }
    }
}