<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\RefTa;

class RefTaKurikulumSeeder extends Seeder
{
    public function run(): void
    {
        $data = [
            ['KODE_TA' => 1,  'TA' => '2018/2019', 'SEMESTER' => 'Ganjil', 'IS_CURRENT' => 0],
            ['KODE_TA' => 2,  'TA' => '2018/2019', 'SEMESTER' => 'Genap',  'IS_CURRENT' => 0],
            ['KODE_TA' => 3,  'TA' => '2019/2020', 'SEMESTER' => 'Ganjil', 'IS_CURRENT' => 0],
            ['KODE_TA' => 4,  'TA' => '2019/2020', 'SEMESTER' => 'Genap',  'IS_CURRENT' => 0],
            ['KODE_TA' => 5,  'TA' => '2020/2021', 'SEMESTER' => 'Ganjil', 'IS_CURRENT' => 0],
            ['KODE_TA' => 6,  'TA' => '2020/2021', 'SEMESTER' => 'Genap',  'IS_CURRENT' => 0],
            ['KODE_TA' => 7,  'TA' => '2021/2022', 'SEMESTER' => 'Ganjil', 'IS_CURRENT' => 0],
            ['KODE_TA' => 8,  'TA' => '2021/2022', 'SEMESTER' => 'Genap',  'IS_CURRENT' => 0],
            ['KODE_TA' => 9,  'TA' => '2022/2023', 'SEMESTER' => 'Ganjil', 'IS_CURRENT' => 0],
            ['KODE_TA' => 10, 'TA' => '2022/2023', 'SEMESTER' => 'Genap',  'IS_CURRENT' => 0],
            ['KODE_TA' => 11, 'TA' => '2023/2024', 'SEMESTER' => 'Ganjil', 'IS_CURRENT' => 0],
            ['KODE_TA' => 12, 'TA' => '2023/2024', 'SEMESTER' => 'Genap',  'IS_CURRENT' => 0],
            ['KODE_TA' => 13, 'TA' => '2024/2025', 'SEMESTER' => 'Ganjil', 'IS_CURRENT' => 0],
            ['KODE_TA' => 14, 'TA' => '2024/2025', 'SEMESTER' => 'Genap',  'IS_CURRENT' => 0],
            ['KODE_TA' => 15, 'TA' => '2025/2026', 'SEMESTER' => 'Ganjil', 'IS_CURRENT' => 1],
            ['KODE_TA' => 16, 'TA' => '2025/2026', 'SEMESTER' => 'Genap',  'IS_CURRENT' => 0],
        ];

        foreach ($data as $row) {
            RefTa::firstOrCreate(
                ['KODE_TA' => $row['KODE_TA']],
                [
                    'TA'         => $row['TA'],
                    'SEMESTER'   => $row['SEMESTER'],
                    'IS_CURRENT' => $row['IS_CURRENT'],
                ]
            );
        }
    }
}