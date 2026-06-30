<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\MstTujuanPembelajaran;

class MstTujuanPembelajaranKurikulumSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $dataTujuanPembelajaran = [
            ['ID_TUJUAN_PEMB' => 1, 'ID_CAP_PEMB' => 1, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu memahami pentingnya K3 di lingkungan kerja', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 2, 'ID_CAP_PEMB' => 1, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu menjelaskan prosedur keselamatan kerja', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 3, 'ID_CAP_PEMB' => 2, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu menggunakan APD dengan benar', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 4, 'ID_CAP_PEMB' => 2, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu menggunakan alat pemadam kebakaran sederhana', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 5, 'ID_CAP_PEMB' => 3, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu menjaga kebersihan diri saat praktik', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 6, 'ID_CAP_PEMB' => 3, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu menjaga sanitasi dapur dan makanan', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 7, 'ID_CAP_PEMB' => 4, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu membaca dan memahami resep standar', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 8, 'ID_CAP_PEMB' => 4, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu menentukan kebutuhan alat dan bahan', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 9, 'ID_CAP_PEMB' => 5, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu menyiapkan alat pengolahan makanan', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 10, 'ID_CAP_PEMB' => 5, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu membersihkan bahan makanan sebelum diolah', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 11, 'ID_CAP_PEMB' => 6, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu melakukan pencatatan inventaris alat', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 12, 'ID_CAP_PEMB' => 6, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu menyimpan bahan sesuai standar', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 13, 'ID_CAP_PEMB' => 7, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu memahami resep masakan Indonesia', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 14, 'ID_CAP_PEMB' => 8, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu mengolah makanan kontinental sederhana', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 15, 'ID_CAP_PEMB' => 9, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu mengolah makanan oriental sederhana', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 16, 'ID_CAP_PEMB' => 10, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu membuat produk pastry dasar', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 17, 'ID_CAP_PEMB' => 10, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu membuat produk bakery dasar', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 18, 'ID_CAP_PEMB' => 11, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu menerapkan teknik plating makanan', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 19, 'ID_CAP_PEMB' => 12, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu mengemas makanan dengan rapi', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 20, 'ID_CAP_PEMB' => 13, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu membuat garnish sederhana', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 21, 'ID_CAP_PEMB' => 14, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu melayani pelanggan dengan sopan', 'IS_DELETE' => 0],
            ['ID_TUJUAN_PEMB' => 22, 'ID_CAP_PEMB' => 15, 'DESKRIPSI_TUJUAN_PEMB' => 'Peserta didik mampu berkomunikasi dengan pelanggan secara baik', 'IS_DELETE' => 0],
        ];

        foreach ($dataTujuanPembelajaran as $tp) {
            MstTujuanPembelajaran::firstOrCreate(
                ['ID_TUJUAN_PEMB' => $tp['ID_TUJUAN_PEMB']],
                $tp
            );
        }
    }
}