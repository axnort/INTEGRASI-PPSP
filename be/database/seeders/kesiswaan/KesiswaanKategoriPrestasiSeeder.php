<?php

namespace Database\Seeders\kesiswaan;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class KesiswaanKategoriPrestasiSeeder extends Seeder
{
    public function run(): void
    {
        $data = [
            [
                'ID_REF_KAT_PRESTASI' => 1,
                'NAMA_KAT_PRESTASI' => 'Akademik',
            ],
            [
                'ID_REF_KAT_PRESTASI' => 2,
                'NAMA_KAT_PRESTASI' => 'Non-akademik',
            ],
            [
                'ID_REF_KAT_PRESTASI' => 3,
                'NAMA_KAT_PRESTASI' => 'Kepengurusan',
            ],
        ];

        DB::table('ref_kategori_prestasi')->upsert(
            $data,
            ['ID_REF_KAT_PRESTASI'],
            ['NAMA_KAT_PRESTASI']
        );
    }
}
