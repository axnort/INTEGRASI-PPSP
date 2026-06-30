<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\MstProsem;

class MstProsemKurikulumSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Data disesuaikan dengan seeder Prota: NIP Validator menggunakan 0008
        $dataProsem = [
            [
                'ID_PROSEM'            => 1,
                'ID_PROTA'             => 4,
                'SEMESTER_PROSEM'      => null,
                'ALOKASI_SEMESTER'     => 'Ganjil',
                'ALOKASI_BULAN'        => '7:4;9:2;8:4;10:2;11:3;12:3',
                'ALOKASI_MINGGU'       => null,
                'NIP_VALIDATOR_PROSEM' => '0008',
                'STATUS_PROSEM'        => 'Menunggu Verifikasi',
            ],
            [
                'ID_PROSEM'            => 2,
                'ID_PROTA'             => 4,
                'SEMESTER_PROSEM'      => null,
                'ALOKASI_SEMESTER'     => 'Genap',
                'ALOKASI_BULAN'        => '1:4;2:4;3:5;4:3;5:2;6:4',
                'ALOKASI_MINGGU'       => null,
                'NIP_VALIDATOR_PROSEM' => '0008',
                'STATUS_PROSEM'        => 'Terverifikasi',
            ],
            [
                'ID_PROSEM'            => 3,
                'ID_PROTA'             => 5,
                'SEMESTER_PROSEM'      => null,
                'ALOKASI_SEMESTER'     => 'Ganjil',
                'ALOKASI_BULAN'        => '7:5;8:3;9:4;10:4;11:2;12:2',
                'ALOKASI_MINGGU'       => null,
                'NIP_VALIDATOR_PROSEM' => '0008',
                'STATUS_PROSEM'        => 'Revisi',
            ],
        ];

        foreach ($dataProsem as $prosem) {
            MstProsem::firstOrCreate(
                // Menggunakan ID_PROSEM sebagai kunci pencarian agar data tidak ganda
                ['ID_PROSEM' => $prosem['ID_PROSEM']], 
                $prosem
            );
        }
    }
}