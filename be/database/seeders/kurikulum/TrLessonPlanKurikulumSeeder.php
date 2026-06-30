<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\TrLessonPlan;

class TrLessonPlanKurikulumSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Data disesuaikan: ID_KELAS = 1, ID_ATP = 1-5, NIP_VALIDATOR = 0018
        $tsvData = <<<'TSV'
1	1	MP001	1	2025-07-19 00:00:00	2025-07-20 00:00:00	Iman dan Taqwa dalam Kehidupan Sehari-hari	Disetujui	0003
2	2	MP002	1	2025-07-31 00:00:00	2025-08-02 00:00:00	Toleransi Antar Umat Beragama	Menunggu Persetujuan	
3	3	MP003	1	2025-08-17 00:00:00	2025-08-18 00:00:00	Teks Narasi dan Penulisan Kreatif	Menunggu Persetujuan	
4	4	MP004	1	2025-08-31 00:00:00	2025-09-01 00:00:00	Membaca Kritis dan Literasi	Disetujui	0003
5	5	MP005	1	2025-09-08 00:00:00	2025-09-10 00:00:00	Menulis Surat Resmi dan Non-Resmi	Disetujui	0003
TSV;

        $lines = explode("\n", trim($tsvData));

        foreach ($lines as $line) {
            $cols = explode("\t", trim($line, "\r\n"));

            if (count($cols) < 8) continue; // Pastikan kolom minimal terpenuhi

            TrLessonPlan::firstOrCreate(
                ['ID_LESSON_PLAN' => $cols[0]], 
                [
                    'ID_ATP'                    => $cols[1] !== '' ? $cols[1] : null,
                    'KODE_MAPEL'                => $cols[2] !== '' ? $cols[2] : null,
                    'ID_KELAS'                  => $cols[3] !== '' ? $cols[3] : null,
                    'TGL_MULAI_LESSON_PLAN'     => $cols[4] !== '' ? $cols[4] : null,
                    'TGL_SELESAI_LESSON_PLAN'   => $cols[5] !== '' ? $cols[5] : null,
                    'MATERI_PELAJARAN'          => $cols[6] !== '' ? $cols[6] : null,
                    'STATUS_LESSON_PLAN'        => $cols[7] !== '' ? $cols[7] : null,
                    'NIP_VALIDATOR_LESSON_PLAN' => (isset($cols[8]) && $cols[8] !== '') ? $cols[8] : null,
                ]
            );
        }
    }
}