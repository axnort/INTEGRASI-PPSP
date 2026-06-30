<?php

namespace Database\Seeders\perpustakaan;

use App\Models\RefKoleksi;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Schema;

class RefKoleksiSeeder extends Seeder
{
    public const DEFAULT_CATEGORIES = [
        '000' => 'Karya Umum',
        '031' => 'Kamus Bahasa Indonesia',
        '032' => 'Kamus Bahasa Indonesia - Inggris',
        '033' => 'Kamus Bahasa Indonesia - Belanda',
        '039' => 'Kamus Bahasa Jawa',
        '050' => 'Majalah',
        '069' => 'Museum',
        '090' => 'Terbitan Langka, Sekali Terbit',
        '100' => 'Filsafat',
        '200' => 'Agama',
        '300' => 'Ilmu-ilmu Sosial',
        '400' => 'Bahasa',
        '500' => 'Ilmu-ilmu Murni, Eksakta',
        '600' => 'Ilmu-ilmu Terapan',
        '700' => 'Kesenian dan Olah Raga',
        '800' => 'Kesusasteraan',
        '900' => 'Sejarah, Geografi',
    ];

    public function run(): void
    {
        if (! Schema::hasTable('ref_koleksi') && ! Schema::hasTable('ref_koleksi')) {
            $this->command?->warn('Tabel ref_koleksi tidak ditemukan. Seeder kategori buku dilewati.');
            return;
        }

        $nextId = ((int) RefKoleksi::query()->max('ID_REF_KOLEKSI')) + 1;

        foreach (self::DEFAULT_CATEGORIES as $code => $description) {
            $category = RefKoleksi::query()
                ->where('NO_KATEGORI_BUKU', $code)
                ->first();

            if (! $category) {
                $category = new RefKoleksi;
                $category->ID_REF_KOLEKSI = $nextId++;
                $category->NO_KATEGORI_BUKU = $code;
            }

            $category->DESKRIPSI_KATEGORI = $description;
            $category->IS_DELETE = false;
            $category->save();
        }
    }
}
