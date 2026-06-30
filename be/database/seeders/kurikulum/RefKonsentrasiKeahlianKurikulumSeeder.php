<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\RefKonsentrasiKeahlian;

class RefKonsentrasiKeahlianKurikulumSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $dataKonsentrasi = [
            [
                'ID_KONSENTRASI_KEAHLIAN' => 1,
                'ID_PROG_KEAHLIAN' => 1,
                'NAMA_KONSENTRASI_KEAHLIAN' => 'PERHOTELAN',
            ],
            [
                'ID_KONSENTRASI_KEAHLIAN' => 2,
                'ID_PROG_KEAHLIAN' => 2,
                'NAMA_KONSENTRASI_KEAHLIAN' => 'KULINER',
            ],
            [
                'ID_KONSENTRASI_KEAHLIAN' => 3,
                'ID_PROG_KEAHLIAN' => 3,
                'NAMA_KONSENTRASI_KEAHLIAN' => 'DESAIN & PRODUKSI BUSANA',
            ],
        ];

        foreach ($dataKonsentrasi as $konsentrasi) {
            RefKonsentrasiKeahlian::firstOrCreate(
                ['ID_KONSENTRASI_KEAHLIAN' => $konsentrasi['ID_KONSENTRASI_KEAHLIAN']],
                $konsentrasi
            );
        }
    }
}