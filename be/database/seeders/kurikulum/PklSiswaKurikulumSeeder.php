<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\PklSiswa;

class PklSiswaKurikulumSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Data disesuaikan: ID_SISWA_TETAP (1,2,3), ID_MITRA_PKL (1,2,3), NIP_KARYAWAN (0005,0006,0007)
        $tsvData = <<<'TSV'
1	1	1	0005	15	Selesai	2025-07-07 07:00:00	2025-09-26 16:00:00	88.5	Standar Pelayanan Kamar di Hotel Grand Mercure Yogyakarta	https://drive.smkbopkri2.sch.id/pkl/pkl_37.pdf	https://maps.example.com/pkl/37	5.2
2	2	2	0006	15	Berlangsung	2025-10-06 07:00:00	2025-12-26 16:00:00				https://maps.example.com/pkl/39	3.8
3	3	3	0007	15	Menunggu	2026-01-05 07:00:00	2026-03-27 16:00:00					
TSV;

        $lines = explode("\n", trim($tsvData));

        foreach ($lines as $line) {
            $cols = explode("\t", trim($line, "\r\n"));

            if (count($cols) < 8) continue; // Pastikan kolom wajib terpenuhi

            // Pengecekan aman (isset) karena data yang statusnya Menunggu/Berlangsung seringkali kosong di akhir baris (tabulatif)
            $nilaiPkl       = (isset($cols[8]) && trim($cols[8]) !== '') ? $cols[8] : null;
            $judulLaporan   = (isset($cols[9]) && trim($cols[9]) !== '') ? $cols[9] : null;
            $linkLaporan    = (isset($cols[10]) && trim($cols[10]) !== '') ? $cols[10] : null;
            $linkGambarMap  = (isset($cols[11]) && trim($cols[11]) !== '') ? $cols[11] : null;
            $jarakKeMitra   = (isset($cols[12]) && trim($cols[12]) !== '') ? $cols[12] : null;

            PklSiswa::firstOrCreate(
                ['ID_PKL_SISWA' => $cols[0]], 
                [
                    'ID_SISWA_TETAP'        => $cols[1] !== '' ? $cols[1] : null,
                    'ID_MITRA_PKL'          => $cols[2] !== '' ? $cols[2] : null,
                    'NIP_KARYAWAN'          => $cols[3] !== '' ? $cols[3] : null,
                    'KODE_TA'               => $cols[4] !== '' ? $cols[4] : null,
                    'STATUS_PKL_SISWA'      => $cols[5] !== '' ? $cols[5] : null,
                    'TGL_MULAI_PKL_SISWA'   => $cols[6] !== '' ? $cols[6] : null,
                    'TGL_SELESAI_PKL_SISWA' => $cols[7] !== '' ? $cols[7] : null,
                    'NILAI_PKL'             => $nilaiPkl,
                    'JUDUL_LAPORAN_PKL'     => $judulLaporan,
                    'LINK_LAPORAN_PKL'      => $linkLaporan,
                    'LINK_GAMBAR_MAP'       => $linkGambarMap,
                    'JARAK_KE_MITRA'        => $jarakKeMitra,
                ]
            );
        }
    }
}