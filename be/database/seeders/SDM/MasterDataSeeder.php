<?php

namespace Database\Seeders\SDM;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class MasterDataSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // 1. Seed Item Evaluasi Mandiri
        $kompetensiEvaluasi = [
            'Integritas & Etika Profesional',
            'Komitmen terhadap Organisasi',
            'Disiplin & Tanggung Jawab',
            'Kerjasama & Kolaborasi',
            'Inovasi & Pengembangan',
        ];

        foreach ($kompetensiEvaluasi as $nama) {
            DB::table('mst_evaluasi_mandiri')->updateOrInsert(
                ['NAMA_KOMPETENSI_EVALUASI' => $nama],
                ['IS_VALID_EVAL' => 1, 'IS_DELETE' => 0]
            );
        }

        // 2. Seed Item PKG
        $mstPkgItems = [
            ['NAMA_KOMPETENSI_PKG' => 'Pedagogik',     'JENIS_KOMPETENSI_PKG' => 'Kompetensi Inti',     'BOBOT_KOMPETENSI_PKG' => 1.0],
            ['NAMA_KOMPETENSI_PKG' => 'Kepribadian',   'JENIS_KOMPETENSI_PKG' => 'Kompetensi Inti',     'BOBOT_KOMPETENSI_PKG' => 1.0],
            ['NAMA_KOMPETENSI_PKG' => 'Sosial',        'JENIS_KOMPETENSI_PKG' => 'Kompetensi Inti',     'BOBOT_KOMPETENSI_PKG' => 1.0],
            ['NAMA_KOMPETENSI_PKG' => 'Profesional',   'JENIS_KOMPETENSI_PKG' => 'Kompetensi Inti',     'BOBOT_KOMPETENSI_PKG' => 1.0],
            ['NAMA_KOMPETENSI_PKG' => 'Integritas',    'JENIS_KOMPETENSI_PKG' => 'Kompetensi Tambahan', 'BOBOT_KOMPETENSI_PKG' => 1.0],
            ['NAMA_KOMPETENSI_PKG' => 'Disiplin',      'JENIS_KOMPETENSI_PKG' => 'Kompetensi Tambahan', 'BOBOT_KOMPETENSI_PKG' => 1.0],
        ];

        foreach ($mstPkgItems as $item) {
            DB::table('mst_pkg')->updateOrInsert(
                ['NAMA_KOMPETENSI_PKG' => $item['NAMA_KOMPETENSI_PKG']],
                [
                    'JENIS_KOMPETENSI_PKG' => $item['JENIS_KOMPETENSI_PKG'],
                    'BOBOT_KOMPETENSI_PKG' => $item['BOBOT_KOMPETENSI_PKG'],
                    'IS_DELETE' => 0
                ]
            );
        }
    }
}
