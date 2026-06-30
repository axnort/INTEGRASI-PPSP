<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\MstKurikulum;

class MstKurikulumKurikulumSeeder extends Seeder
{
    public function run(): void
    {
        $data = [
            ['ID_KURIKULUM' => 1,  'NAMA_KURIKULUM' => 'Kurikulum 2013',                    'NO_SK_PENETAPAN' => '421.5/001/2018', 'STATUS_KURIKULUM' => 'Tidak Aktif', 'IS_DELETE' => 0],
            ['ID_KURIKULUM' => 2,  'NAMA_KURIKULUM' => 'Kurikulum 2013 Revisi',              'NO_SK_PENETAPAN' => '421.5/002/2019', 'STATUS_KURIKULUM' => 'Tidak Aktif', 'IS_DELETE' => 0],
            ['ID_KURIKULUM' => 3,  'NAMA_KURIKULUM' => 'Kurikulum Darurat Covid',            'NO_SK_PENETAPAN' => '421.5/003/2020', 'STATUS_KURIKULUM' => 'Tidak Aktif', 'IS_DELETE' => 0],
            ['ID_KURIKULUM' => 4,  'NAMA_KURIKULUM' => 'Kurikulum Merdeka Mandiri Belajar',  'NO_SK_PENETAPAN' => '421.5/004/2021', 'STATUS_KURIKULUM' => 'Tidak Aktif', 'IS_DELETE' => 0],
            ['ID_KURIKULUM' => 5,  'NAMA_KURIKULUM' => 'Kurikulum Merdeka Mandiri Berubah',  'NO_SK_PENETAPAN' => '421.5/005/2022', 'STATUS_KURIKULUM' => 'Tidak Aktif', 'IS_DELETE' => 0],
            ['ID_KURIKULUM' => 6,  'NAMA_KURIKULUM' => 'Kurikulum Merdeka Mandiri Berbagi',  'NO_SK_PENETAPAN' => '421.5/006/2023', 'STATUS_KURIKULUM' => 'Tidak Aktif', 'IS_DELETE' => 0],
            ['ID_KURIKULUM' => 7,  'NAMA_KURIKULUM' => 'Kurikulum SMK Pusat Keunggulan',    'NO_SK_PENETAPAN' => '421.5/007/2023', 'STATUS_KURIKULUM' => 'Tidak Aktif', 'IS_DELETE' => 0],
            ['ID_KURIKULUM' => 8,  'NAMA_KURIKULUM' => 'Kurikulum Kuliner Fase F',           'NO_SK_PENETAPAN' => '421.5/008/2024', 'STATUS_KURIKULUM' => 'Tidak Aktif', 'IS_DELETE' => 0],
            ['ID_KURIKULUM' => 9,  'NAMA_KURIKULUM' => 'Kurikulum Perhotelan Fase F',        'NO_SK_PENETAPAN' => '421.5/009/2024', 'STATUS_KURIKULUM' => 'Tidak Aktif', 'IS_DELETE' => 0],
            ['ID_KURIKULUM' => 10, 'NAMA_KURIKULUM' => 'Kurikulum Busana Fase F',            'NO_SK_PENETAPAN' => '421.5/010/2024', 'STATUS_KURIKULUM' => 'Tidak Aktif', 'IS_DELETE' => 0],
            ['ID_KURIKULUM' => 11, 'NAMA_KURIKULUM' => 'Kurikulum Coding dan AI',            'NO_SK_PENETAPAN' => '421.5/011/2025', 'STATUS_KURIKULUM' => 'Tidak Aktif', 'IS_DELETE' => 0],
            ['ID_KURIKULUM' => 12, 'NAMA_KURIKULUM' => 'Kurikulum Projek P5',               'NO_SK_PENETAPAN' => '421.5/012/2025', 'STATUS_KURIKULUM' => 'Tidak Aktif', 'IS_DELETE' => 0],
            ['ID_KURIKULUM' => 13, 'NAMA_KURIKULUM' => 'Kurikulum Industri Pariwisata',      'NO_SK_PENETAPAN' => '421.5/013/2025', 'STATUS_KURIKULUM' => 'Tidak Aktif', 'IS_DELETE' => 0],
            ['ID_KURIKULUM' => 14, 'NAMA_KURIKULUM' => 'Kurikulum Teaching Factory',         'NO_SK_PENETAPAN' => '421.5/014/2025', 'STATUS_KURIKULUM' => 'Tidak Aktif', 'IS_DELETE' => 0],
            ['ID_KURIKULUM' => 15, 'NAMA_KURIKULUM' => 'Kurikulum Merdeka SMK BOPKRI 2',    'NO_SK_PENETAPAN' => '421.5/015/2025', 'STATUS_KURIKULUM' => 'Aktif',       'IS_DELETE' => 0],
        ];

        foreach ($data as $row) {
            MstKurikulum::firstOrCreate(
                ['ID_KURIKULUM' => $row['ID_KURIKULUM']],
                [
                    'NAMA_KURIKULUM'   => $row['NAMA_KURIKULUM'],
                    'NO_SK_PENETAPAN'  => $row['NO_SK_PENETAPAN'],
                    'STATUS_KURIKULUM' => $row['STATUS_KURIKULUM'],
                    'IS_DELETE'        => $row['IS_DELETE'],
                ]
            );
        }
    }
}