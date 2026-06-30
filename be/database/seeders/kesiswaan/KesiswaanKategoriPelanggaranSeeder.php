<?php

namespace Database\Seeders\kesiswaan;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class KesiswaanKategoriPelanggaranSeeder extends Seeder
{
    public function run(): void
    {
        $data = [
            [
                'ID_REF_KAT_PELANGGARAN' => 1,
                'NAMA_KAT_PELANGGARAN' => 'Kelakuan',
            ],
            [
                'ID_REF_KAT_PELANGGARAN' => 2,
                'NAMA_KAT_PELANGGARAN' => 'Kerajinan',
            ],
            [
                'ID_REF_KAT_PELANGGARAN' => 3,
                'NAMA_KAT_PELANGGARAN' => 'Kerapihan',
            ],
        ];

        DB::table('ref_kat_pelanggaran')->upsert(
            $data,
            ['ID_REF_KAT_PELANGGARAN'],
            ['NAMA_KAT_PELANGGARAN']
        );
    }
}
