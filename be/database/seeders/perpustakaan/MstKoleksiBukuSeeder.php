<?php

namespace Database\Seeders\perpustakaan;

use App\Models\CpKoleksi;
use App\Models\MstKoleksiBuku;
use App\Models\RefKoleksi;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class MstKoleksiBukuSeeder extends Seeder
{
    private const BOOKS = [
        [
            'isbn' => '9786020000011',
            'category' => '000',
            'title' => 'Ensiklopedia Pelajar',
            'author' => 'Tim Pustaka',
            'publisher' => 'Pustaka Sekolah',
            'year' => '2021',
            'copies' => 4,
            'pages' => 240,
            'size' => '18 x 25 cm',
            'rack' => 'A-000-01',
        ],
        [
            'isbn' => '9786020000028',
            'category' => '100',
            'title' => 'Filsafat Dasar',
            'author' => 'R. Wijaya',
            'publisher' => 'Cakrawala Ilmu',
            'year' => '2020',
            'copies' => 3,
            'pages' => 180,
            'size' => '15 x 23 cm',
            'rack' => 'B-100-01',
        ],
        [
            'isbn' => '9786020000035',
            'category' => '200',
            'title' => 'Akhlak dan Ibadah',
            'author' => 'Ahmad Hasan',
            'publisher' => 'Nur Ilmu',
            'year' => '2019',
            'copies' => 5,
            'pages' => 210,
            'size' => '15 x 23 cm',
            'rack' => 'C-200-01',
        ],
        [
            'isbn' => '9786020000042',
            'category' => '300',
            'title' => 'Sosiologi Sekolah',
            'author' => 'Dian Kartika',
            'publisher' => 'Media Eduka',
            'year' => '2022',
            'copies' => 4,
            'pages' => 196,
            'size' => '17 x 24 cm',
            'rack' => 'D-300-01',
        ],
        [
            'isbn' => '9786020000059',
            'category' => '400',
            'title' => 'Bahasa Indonesia',
            'author' => 'Sri Lestari',
            'publisher' => 'Bahasa Kita',
            'year' => '2021',
            'copies' => 6,
            'pages' => 224,
            'size' => '17 x 24 cm',
            'rack' => 'E-400-01',
        ],
        [
            'isbn' => '9786020000066',
            'category' => '500',
            'title' => 'Matematika Terapan',
            'author' => 'Budi Santoso',
            'publisher' => 'Sains Muda',
            'year' => '2023',
            'copies' => 5,
            'pages' => 260,
            'size' => '18 x 25 cm',
            'rack' => 'F-500-01',
        ],
        [
            'isbn' => '9786020000073',
            'category' => '600',
            'title' => 'Pemrograman Web',
            'author' => 'Andi Pratama',
            'publisher' => 'Tekno Media',
            'year' => '2024',
            'copies' => 7,
            'pages' => 280,
            'size' => '18 x 25 cm',
            'rack' => 'G-600-01',
        ],
        [
            'isbn' => '9786020000080',
            'category' => '700',
            'title' => 'Seni Musik Nusantara',
            'author' => 'Nina Laras',
            'publisher' => 'Nada Budaya',
            'year' => '2018',
            'copies' => 3,
            'pages' => 160,
            'size' => '17 x 24 cm',
            'rack' => 'H-700-01',
        ],
        [
            'isbn' => '9786020000097',
            'category' => '800',
            'title' => 'Antologi Cerpen',
            'author' => 'Maya Putri',
            'publisher' => 'Sastra Muda',
            'year' => '2022',
            'copies' => 4,
            'pages' => 176,
            'size' => '14 x 21 cm',
            'rack' => 'I-800-01',
        ],
        [
            'isbn' => '9786020000103',
            'category' => '900',
            'title' => 'Sejarah Indonesia',
            'author' => 'Hendra Gunawan',
            'publisher' => 'Lintas Sejarah',
            'year' => '2020',
            'copies' => 4,
            'pages' => 236,
            'size' => '17 x 24 cm',
            'rack' => 'J-900-01',
        ],
        [
            'isbn' => '9786020000110',
            'category' => '032',
            'title' => 'Kamus Inggris',
            'author' => 'L. Hartono',
            'publisher' => 'Kata Dunia',
            'year' => '2017',
            'copies' => 3,
            'pages' => 320,
            'size' => '13 x 19 cm',
            'rack' => 'A-032-01',
        ],
        [
            'isbn' => '9786020000127',
            'category' => '050',
            'title' => 'Majalah Sains',
            'author' => 'Redaksi Sains',
            'publisher' => 'Sains Populer',
            'year' => '2024',
            'copies' => 2,
            'pages' => 64,
            'size' => '21 x 29 cm',
            'rack' => 'A-050-01',
        ],
    ];

    public function run(): void
    {
        if (! Schema::hasTable('mst_koleksi_buku') && ! Schema::hasTable('mst_koleksi_buku')) {
            $this->command?->warn('Tabel mst_koleksi_buku tidak ditemukan. Seeder koleksi buku dilewati.');
            return;
        }

        $this->call(RefKoleksiSeeder::class);
        $hasRelationTable = Schema::hasTable('relation_1116');
        $hasCopyTable = Schema::hasTable('cp_koleksi');

        foreach (self::BOOKS as $bookIndex => $book) {
            MstKoleksiBuku::query()->updateOrCreate(
                ['ISBN' => $book['isbn']],
                [
                    'JUDUL_KOLEKSI' => $book['title'],
                    'PENGARANG' => $book['author'],
                    'PENERBIT' => $book['publisher'],
                    'TAHUN' => $book['year'],
                    'TGL_MASUK_KOLEKSI' => $book['year'].'-07-01 08:00:00',
                    'JUMLAH_EKSEMPLAR' => $book['copies'],
                    'JUMLAH_HALAMAN' => $book['pages'],
                    'UKURAN_BUKU' => $book['size'],
                    'BIBLIOGRAFI' => $book['author'].'. '.$book['title'].'. '.$book['publisher'].', '.$book['year'].'.',
                    'INDEKS_AWAL_AKHIR' => 1,
                    'KETERANGAN_BUKU' => 'Data contoh koleksi perpustakaan untuk pengujian aplikasi.',
                    'NO_RAK_BUKU' => $book['rack'],
                    'LINK_COVER_BUKU' => null,
                    'IS_DELETE' => false,
                ]
            );

            $category = RefKoleksi::query()
                ->where('NO_KATEGORI_BUKU', $book['category'])
                ->first();

            if ($hasRelationTable && $category) {
                DB::table('relation_1116')->updateOrInsert([
                    'ID_REF_KOLEKSI' => $category->ID_REF_KOLEKSI,
                    'ISBN' => $book['isbn'],
                ]);
            }

            if (! $hasCopyTable) {
                continue;
            }

            for ($copyNumber = 1; $copyNumber <= $book['copies']; $copyNumber++) {
                $copyId = 20000 + ($bookIndex * 100) + $copyNumber;

                CpKoleksi::query()->updateOrCreate(
                    [
                        'ISBN' => $book['isbn'],
                        'ID_CP_KOLEKSI' => $copyId++,
                    ],
                    [
                        'ID_MST_LAPORAN' => null,
                        'STATUS_BUKU' => 'Tersedia',
                    ]
                );
            }
        }
    }
}
