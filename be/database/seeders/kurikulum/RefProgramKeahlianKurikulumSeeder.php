<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\RefProgramKeahlian;

class RefProgramKeahlianKurikulumSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $dataProgram = [
            [
                'ID_PROG_KEAHLIAN' => 1,
                'ID_KURIKULUM' => 15,
                'NAMA_PROG_KEAHLIAN' => 'Perhotelan',
            ],
            [
                'ID_PROG_KEAHLIAN' => 2,
                'ID_KURIKULUM' => 15,
                'NAMA_PROG_KEAHLIAN' => 'Tata Boga',
            ],
            [
                'ID_PROG_KEAHLIAN' => 3,
                'ID_KURIKULUM' => 15,
                'NAMA_PROG_KEAHLIAN' => 'Tata Busana',
            ],
        ];

        foreach ($dataProgram as $program) {
            RefProgramKeahlian::firstOrCreate(
                ['ID_PROG_KEAHLIAN' => $program['ID_PROG_KEAHLIAN']],
                $program
            );
        }
    }
}