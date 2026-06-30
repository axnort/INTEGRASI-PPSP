<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\MstTingkat;

class MstTingkatKurikulumSeeder extends Seeder
{
    public function run(): void
    {
        $data = [
            ['ID_TINGKAT' => 1, 'NAMA_TINGKATAN' => 'X',   'IS_DELETE' => 0],
            ['ID_TINGKAT' => 2, 'NAMA_TINGKATAN' => 'XI',  'IS_DELETE' => 0],
            ['ID_TINGKAT' => 3, 'NAMA_TINGKATAN' => 'XII', 'IS_DELETE' => 0],
        ];

        foreach ($data as $row) {
            MstTingkat::firstOrCreate(
                ['ID_TINGKAT' => $row['ID_TINGKAT']],
                [
                    'NAMA_TINGKATAN' => $row['NAMA_TINGKATAN'],
                    'IS_DELETE'      => $row['IS_DELETE'],
                ]
            );
        }
    }
}