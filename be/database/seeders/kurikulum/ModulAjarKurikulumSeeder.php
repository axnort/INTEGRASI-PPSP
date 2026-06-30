<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\ModulAjar;

class ModulAjarKurikulumSeeder extends Seeder
{
    public function run(): void
    {
        $data = [
            // Kesehatan dan Keselamatan Kerja
            [
                'ID_MODUL_AJAR'    => 1,
                'JUDUL_MODUL'      => 'Dasar Keselamatan Kerja',
                'KEGIATAN_AWAL'    => 'Guru membuka pembelajaran dan memberikan pertanyaan pemantik',
                'KEGIATAN_INTI'    => 'Peserta didik mempelajari konsep dasar K3 dan diskusi kelompok',
                'KEGIATAN_PENUTUP' => 'Guru bersama peserta didik menyimpulkan materi pembelajaran',
                'LAMPIRAN_MODUL'   => 'lampiran/k3.pdf',
            ],
            [
                'ID_MODUL_AJAR'    => 2,
                'JUDUL_MODUL'      => 'Penggunaan APD',
                'KEGIATAN_AWAL'    => 'Guru menjelaskan pentingnya alat pelindung diri',
                'KEGIATAN_INTI'    => 'Peserta didik mempraktikkan penggunaan APD sesuai prosedur',
                'KEGIATAN_PENUTUP' => 'Guru memberikan refleksi dan evaluasi pembelajaran',
                'LAMPIRAN_MODUL'   => 'lampiran/apd.pdf',
            ],
            [
                'ID_MODUL_AJAR'    => 3,
                'JUDUL_MODUL'      => 'Sanitasi Dapur',
                'KEGIATAN_AWAL'    => 'Guru memberikan contoh sanitasi dapur yang baik',
                'KEGIATAN_INTI'    => 'Peserta didik melakukan praktik sanitasi dapur',
                'KEGIATAN_PENUTUP' => 'Peserta didik menyampaikan hasil praktik',
                'LAMPIRAN_MODUL'   => 'lampiran/sanitasi.pdf',
            ],

            // Persiapan Alat dan Bahan
            [
                'ID_MODUL_AJAR'    => 4,
                'JUDUL_MODUL'      => 'Analisis Resep Standar',
                'KEGIATAN_AWAL'    => 'Guru menjelaskan struktur resep standar',
                'KEGIATAN_INTI'    => 'Peserta didik menganalisis kebutuhan alat dan bahan',
                'KEGIATAN_PENUTUP' => 'Guru memberikan umpan balik hasil analisis',
                'LAMPIRAN_MODUL'   => 'lampiran/resep.pdf',
            ],
            [
                'ID_MODUL_AJAR'    => 5,
                'JUDUL_MODUL'      => 'Persiapan Alat dan Bahan',
                'KEGIATAN_AWAL'    => 'Guru menjelaskan prosedur persiapan alat',
                'KEGIATAN_INTI'    => 'Peserta didik menyiapkan alat dan bahan praktik',
                'KEGIATAN_PENUTUP' => 'Guru mengevaluasi kesiapan praktik peserta didik',
                'LAMPIRAN_MODUL'   => 'lampiran/persiapan.pdf',
            ],
            [
                'ID_MODUL_AJAR'    => 6,
                'JUDUL_MODUL'      => 'Inventaris Dapur',
                'KEGIATAN_AWAL'    => 'Guru menjelaskan pentingnya inventarisasi alat',
                'KEGIATAN_INTI'    => 'Peserta didik mencatat inventaris alat praktik',
                'KEGIATAN_PENUTUP' => 'Guru memberikan penilaian hasil inventaris',
                'LAMPIRAN_MODUL'   => 'lampiran/inventaris.pdf',
            ],

            // Pengolahan Makanan dan Minuman
            [
                'ID_MODUL_AJAR'    => 7,
                'JUDUL_MODUL'      => 'Masakan Indonesia',
                'KEGIATAN_AWAL'    => 'Guru menjelaskan konsep masakan Indonesia',
                'KEGIATAN_INTI'    => 'Peserta didik mempraktikkan pengolahan masakan Indonesia',
                'KEGIATAN_PENUTUP' => 'Guru dan peserta didik melakukan refleksi',
                'LAMPIRAN_MODUL'   => 'lampiran/masakan_indonesia.pdf',
            ],
            [
                'ID_MODUL_AJAR'    => 8,
                'JUDUL_MODUL'      => 'Masakan Kontinental',
                'KEGIATAN_AWAL'    => 'Guru memberikan pengantar materi kontinental',
                'KEGIATAN_INTI'    => 'Peserta didik memasak hidangan kontinental sederhana',
                'KEGIATAN_PENUTUP' => 'Guru mengevaluasi hasil praktik',
                'LAMPIRAN_MODUL'   => 'lampiran/kontinental.pdf',
            ],
            [
                'ID_MODUL_AJAR'    => 9,
                'JUDUL_MODUL'      => 'Masakan Oriental',
                'KEGIATAN_AWAL'    => 'Guru menjelaskan karakteristik masakan oriental',
                'KEGIATAN_INTI'    => 'Peserta didik membuat masakan oriental sederhana',
                'KEGIATAN_PENUTUP' => 'Guru memberikan kesimpulan pembelajaran',
                'LAMPIRAN_MODUL'   => 'lampiran/oriental.pdf',
            ],
            [
                'ID_MODUL_AJAR'    => 10,
                'JUDUL_MODUL'      => 'Pastry dan Bakery',
                'KEGIATAN_AWAL'    => 'Guru menjelaskan dasar pastry dan bakery',
                'KEGIATAN_INTI'    => 'Peserta didik membuat produk pastry dasar',
                'KEGIATAN_PENUTUP' => 'Guru melakukan evaluasi hasil produk',
                'LAMPIRAN_MODUL'   => 'lampiran/pastry.pdf',
            ],

            // Penyajian Makanan dan Minuman
            [
                'ID_MODUL_AJAR'    => 11,
                'JUDUL_MODUL'      => 'Teknik Plating',
                'KEGIATAN_AWAL'    => 'Guru menunjukkan contoh plating makanan',
                'KEGIATAN_INTI'    => 'Peserta didik mempraktikkan teknik plating',
                'KEGIATAN_PENUTUP' => 'Guru memberikan apresiasi dan evaluasi',
                'LAMPIRAN_MODUL'   => 'lampiran/plating.pdf',
            ],
            [
                'ID_MODUL_AJAR'    => 12,
                'JUDUL_MODUL'      => 'Pengemasan Makanan',
                'KEGIATAN_AWAL'    => 'Guru menjelaskan teknik pengemasan makanan',
                'KEGIATAN_INTI'    => 'Peserta didik mengemas makanan sesuai standar',
                'KEGIATAN_PENUTUP' => 'Guru memberikan masukan terhadap hasil kerja',
                'LAMPIRAN_MODUL'   => 'lampiran/packaging.pdf',
            ],
            [
                'ID_MODUL_AJAR'    => 13,
                'JUDUL_MODUL'      => 'Garnish dan Hiasan',
                'KEGIATAN_AWAL'    => 'Guru menjelaskan fungsi garnish',
                'KEGIATAN_INTI'    => 'Peserta didik membuat garnish sederhana',
                'KEGIATAN_PENUTUP' => 'Guru dan peserta didik menyimpulkan materi',
                'LAMPIRAN_MODUL'   => 'lampiran/garnish.pdf',
            ],

            // Pelayanan Makanan dan Minuman
            [
                'ID_MODUL_AJAR'    => 14,
                'JUDUL_MODUL'      => 'Pelayanan Pelanggan',
                'KEGIATAN_AWAL'    => 'Guru menjelaskan etika pelayanan pelanggan',
                'KEGIATAN_INTI'    => 'Peserta didik melakukan simulasi pelayanan',
                'KEGIATAN_PENUTUP' => 'Guru memberikan evaluasi pelayanan',
                'LAMPIRAN_MODUL'   => 'lampiran/pelayanan.pdf',
            ],
            [
                'ID_MODUL_AJAR'    => 15,
                'JUDUL_MODUL'      => 'Komunikasi Efektif',
                'KEGIATAN_AWAL'    => 'Guru memberikan contoh komunikasi efektif',
                'KEGIATAN_INTI'    => 'Peserta didik melakukan roleplay komunikasi pelanggan',
                'KEGIATAN_PENUTUP' => 'Guru memberikan refleksi pembelajaran',
                'LAMPIRAN_MODUL'   => 'lampiran/komunikasi.pdf',
            ],
        ];

        foreach ($data as $row) {
            ModulAjar::firstOrCreate(
                ['ID_MODUL_AJAR' => $row['ID_MODUL_AJAR']],
                [
                    'JUDUL_MODUL'      => $row['JUDUL_MODUL'],
                    'KEGIATAN_AWAL'    => $row['KEGIATAN_AWAL'],
                    'KEGIATAN_INTI'    => $row['KEGIATAN_INTI'],
                    'KEGIATAN_PENUTUP' => $row['KEGIATAN_PENUTUP'],
                    'LAMPIRAN_MODUL'   => $row['LAMPIRAN_MODUL'],
                ]
            );
        }
    }
}