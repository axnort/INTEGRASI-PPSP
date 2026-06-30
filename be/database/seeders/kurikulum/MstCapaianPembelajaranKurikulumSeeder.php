<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\MstCapaianPembelajaran;

class MstCapaianPembelajaranKurikulumSeeder extends Seeder
{
    public function run(): void
    {
        $data = [
            // Kesehatan dan Keselamatan Kerja
            ['ID_CAP_PEMB' => 1,  'DESKRIPSI_CAP_PEMB' => 'Memahami prosedur kesehatan dan keselamatan kerja di lingkungan industri',  'ELEMEN_CAP_PEMB' => 'Kesehatan dan Keselamatan Kerja',  'IS_DELETE' => 0],
            ['ID_CAP_PEMB' => 2,  'DESKRIPSI_CAP_PEMB' => 'Menggunakan alat pelindung diri dan alat pemadam kebakaran sesuai prosedur',  'ELEMEN_CAP_PEMB' => 'Kesehatan dan Keselamatan Kerja',  'IS_DELETE' => 0],
            ['ID_CAP_PEMB' => 3,  'DESKRIPSI_CAP_PEMB' => 'Menerapkan prosedur kebersihan pribadi, dapur, dan makanan',                  'ELEMEN_CAP_PEMB' => 'Kesehatan dan Keselamatan Kerja',  'IS_DELETE' => 0],

            // Persiapan Alat dan Bahan
            ['ID_CAP_PEMB' => 4,  'DESKRIPSI_CAP_PEMB' => 'Menganalisis resep standar untuk kebutuhan alat dan bahan',                   'ELEMEN_CAP_PEMB' => 'Persiapan Alat dan Bahan',         'IS_DELETE' => 0],
            ['ID_CAP_PEMB' => 5,  'DESKRIPSI_CAP_PEMB' => 'Menyiapkan dan membersihkan alat serta bahan pengolahan makanan',             'ELEMEN_CAP_PEMB' => 'Persiapan Alat dan Bahan',         'IS_DELETE' => 0],
            ['ID_CAP_PEMB' => 6,  'DESKRIPSI_CAP_PEMB' => 'Menginventaris alat dan bahan sesuai standar industri',                       'ELEMEN_CAP_PEMB' => 'Persiapan Alat dan Bahan',         'IS_DELETE' => 0],

            // Pengolahan Makanan dan Minuman
            ['ID_CAP_PEMB' => 7,  'DESKRIPSI_CAP_PEMB' => 'Memahami isi resep standar masakan Indonesia',                                'ELEMEN_CAP_PEMB' => 'Pengolahan Makanan dan Minuman',   'IS_DELETE' => 0],
            ['ID_CAP_PEMB' => 8,  'DESKRIPSI_CAP_PEMB' => 'Mengolah makanan kontinental sesuai standar industri',                        'ELEMEN_CAP_PEMB' => 'Pengolahan Makanan dan Minuman',   'IS_DELETE' => 0],
            ['ID_CAP_PEMB' => 9,  'DESKRIPSI_CAP_PEMB' => 'Mengolah makanan oriental sesuai standar industri',                           'ELEMEN_CAP_PEMB' => 'Pengolahan Makanan dan Minuman',   'IS_DELETE' => 0],
            ['ID_CAP_PEMB' => 10, 'DESKRIPSI_CAP_PEMB' => 'Membuat produk pastry dan bakery sesuai standar industri',                    'ELEMEN_CAP_PEMB' => 'Pengolahan Makanan dan Minuman',   'IS_DELETE' => 0],

            // Penyajian Makanan dan Minuman
            ['ID_CAP_PEMB' => 11, 'DESKRIPSI_CAP_PEMB' => 'Menata dan menyajikan makanan dengan teknik plating',                         'ELEMEN_CAP_PEMB' => 'Penyajian Makanan dan Minuman',    'IS_DELETE' => 0],
            ['ID_CAP_PEMB' => 12, 'DESKRIPSI_CAP_PEMB' => 'Mengemas makanan dan minuman sesuai standar industri',                        'ELEMEN_CAP_PEMB' => 'Penyajian Makanan dan Minuman',    'IS_DELETE' => 0],
            ['ID_CAP_PEMB' => 13, 'DESKRIPSI_CAP_PEMB' => 'Membuat hiasan makanan berdasarkan kreativitas peserta didik',                'ELEMEN_CAP_PEMB' => 'Penyajian Makanan dan Minuman',    'IS_DELETE' => 0],

            // Pelayanan Makanan dan Minuman
            ['ID_CAP_PEMB' => 14, 'DESKRIPSI_CAP_PEMB' => 'Melakukan pelayanan makanan dan minuman dengan sikap sopan dan ramah',        'ELEMEN_CAP_PEMB' => 'Pelayanan Makanan dan Minuman',    'IS_DELETE' => 0],
            ['ID_CAP_PEMB' => 15, 'DESKRIPSI_CAP_PEMB' => 'Melakukan komunikasi pelayanan pelanggan dengan baik',                        'ELEMEN_CAP_PEMB' => 'Pelayanan Makanan dan Minuman',    'IS_DELETE' => 0],
        ];

        foreach ($data as $row) {
            MstCapaianPembelajaran::firstOrCreate(
                ['ID_CAP_PEMB' => $row['ID_CAP_PEMB']],
                [
                    'DESKRIPSI_CAP_PEMB' => $row['DESKRIPSI_CAP_PEMB'],
                    'ELEMEN_CAP_PEMB'    => $row['ELEMEN_CAP_PEMB'],
                    'IS_DELETE'          => $row['IS_DELETE'],
                ]
            );
        }
    }
}