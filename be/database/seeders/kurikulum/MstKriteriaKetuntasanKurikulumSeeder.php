<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\MstKriteriaKetuntasan;

class MstKriteriaKetuntasanKurikulumSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Data disusun untuk 5 ID_ATP (1, 2, 3, 4, 5), masing-masing memiliki 4 interval nilai
        $tsvData = <<<'TSV'
1	1	0-40	Belum mencapai, remedial di seluruh bagian	0	KKTP Keselamatan Kerja	Terverifikasi
2	1	41-60	Belum mencapai ketuntasan, remedial di bagian tertentu	0	KKTP Keselamatan Kerja	Terverifikasi
3	1	61-80	Sudah mencapai ketuntasan	0	KKTP Keselamatan Kerja	Terverifikasi
4	1	81-100	Sudah mencapai ketuntasan dan perlu pengayaan	0	KKTP Keselamatan Kerja	Terverifikasi
5	2	0-40	Belum memahami prosedur keselamatan kerja	0	KKTP Prosedur Keselamatan	Terverifikasi
6	2	41-60	Memahami sebagian prosedur keselamatan kerja	0	KKTP Prosedur Keselamatan	Terverifikasi
7	2	61-80	Memahami prosedur keselamatan dengan baik	0	KKTP Prosedur Keselamatan	Terverifikasi
8	2	81-100	Sangat memahami dan mampu mencontohkan prosedur keselamatan	0	KKTP Prosedur Keselamatan	Terverifikasi
9	3	0-40	Belum mampu menggunakan alat pelindung diri	0	KKTP Alat Pelindung Diri	Terverifikasi
10	3	41-60	Menggunakan sebagian alat pelindung diri dengan bimbingan	0	KKTP Alat Pelindung Diri	Terverifikasi
11	3	61-80	Menggunakan alat pelindung diri sesuai standar	0	KKTP Alat Pelindung Diri	Terverifikasi
12	3	81-100	Sangat disiplin dan tepat dalam menggunakan alat pelindung diri	0	KKTP Alat Pelindung Diri	Terverifikasi
13	4	0-40	Belum memahami penggunaan alat pemadam kebakaran	0	KKTP Alat Pemadam Kebakaran	Menunggu Verifikasi
14	4	41-60	Mampu menggunakan alat pemadam dengan banyak bimbingan	0	KKTP Alat Pemadam Kebakaran	Menunggu Verifikasi
15	4	61-80	Mampu menggunakan alat pemadam kebakaran sederhana	0	KKTP Alat Pemadam Kebakaran	Menunggu Verifikasi
16	4	81-100	Sangat terampil menggunakan alat pemadam kebakaran	0	KKTP Alat Pemadam Kebakaran	Menunggu Verifikasi
17	5	0-40	Belum mampu menjaga kebersihan diri saat praktik	0	KKTP Kebersihan Diri	Menunggu Verifikasi
18	5	41-60	Menjaga kebersihan diri namun perlu pengawasan	0	KKTP Kebersihan Diri	Menunggu Verifikasi
19	5	61-80	Menjaga kebersihan diri sebelum dan sesudah praktik dengan baik	0	KKTP Kebersihan Diri	Menunggu Verifikasi
20	5	81-100	Sangat disiplin menjaga kebersihan diri dan area sekitarnya	0	KKTP Kebersihan Diri	Menunggu Verifikasi
TSV;

        // Memecah baris menjadi array
        $lines = explode("\n", trim($tsvData));

        foreach ($lines as $line) {
            // Memecah kolom pada setiap baris berdasarkan tab (\t)
            $cols = explode("\t", trim($line, "\r\n"));

            // Lewati proses jika baris kosong atau jumlah kolom kurang dari 7
            if (count($cols) < 7) continue;

            MstKriteriaKetuntasan::firstOrCreate(
                // Kunci utama untuk menghindari duplikasi data
                ['ID_KKTP' => $cols[0]],
                [
                    'ID_ATP'             => $cols[1] !== '' ? $cols[1] : null,
                    'INTERVAL_NILAI'     => $cols[2] !== '' ? $cols[2] : null,
                    'DESKRIPSI_INTERVAL' => $cols[3] !== '' ? $cols[3] : null,
                    'IS_DELETE'          => $cols[4] !== '' ? $cols[4] : null,
                    'JUDUL_KKTP'         => $cols[5] !== '' ? $cols[5] : null,
                    'STATUS_KKTP'        => $cols[6] !== '' ? $cols[6] : null,
                ]
            );
        }
    }
}