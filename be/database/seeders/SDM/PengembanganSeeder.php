<?php

namespace Database\Seeders\SDM;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class PengembanganSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $today = Carbon::now();

        $data = [
            [
                'NIP_KARYAWAN'              => '0006', // Guru
                'JENIS_PRESTASI_PELATIHAN'  => 'Pelatihan',
                'NAMA_PRETASI_PELATIHAN'    => 'Pelatihan Kurikulum Merdeka Terintegrasi RPL',
                'TEMPAT_PRESTASI_PELATIHAN' => 'Pusdiklat Kemendikbud',
                'TGL_PRESTASI_PELATIHAN'    => Carbon::now()->subMonths(2)->toDateTimeString(),
                'KET_PRESTASI_PELATIHAN'    => 'Lulus dengan predikat Sangat Memuaskan.',
                'TGL_LAPOR'                 => Carbon::now()->subMonths(2)->addDays(3)->toDateTimeString(),
                'STATUS_PRESTASI_PELATIHAN' => 'Disetujui',
            ],
            [
                'NIP_KARYAWAN'              => '0006', // Guru
                'JENIS_PRESTASI_PELATIHAN'  => 'Prestasi',
                'NAMA_PRETASI_PELATIHAN'    => 'Juara 1 Lomba Media Pembelajaran SMK Tingkat Provinsi',
                'TEMPAT_PRESTASI_PELATIHAN' => 'Dinas Pendidikan Provinsi',
                'TGL_PRESTASI_PELATIHAN'    => Carbon::now()->subMonth()->toDateTimeString(),
                'KET_PRESTASI_PELATIHAN'    => 'Mendapat trofi dan sertifikat penghargaan.',
                'TGL_LAPOR'                 => Carbon::now()->subMonth()->addDays(1)->toDateTimeString(),
                'STATUS_PRESTASI_PELATIHAN' => 'Disetujui',
            ],
            [
                'NIP_KARYAWAN'              => '0007', // Karyawan
                'JENIS_PRESTASI_PELATIHAN'  => 'Pelatihan',
                'NAMA_PRETASI_PELATIHAN'    => 'Workshop Pengelolaan Database Surat dan Kearsipan Digital',
                'TEMPAT_PRESTASI_PELATIHAN' => 'Lembaga Administrasi Tata Usaha',
                'TGL_PRESTASI_PELATIHAN'    => Carbon::now()->subDays(10)->toDateTimeString(),
                'KET_PRESTASI_PELATIHAN'    => 'Telah menyerahkan laporan workshop.',
                'TGL_LAPOR'                 => Carbon::now()->subDays(9)->toDateTimeString(),
                'STATUS_PRESTASI_PELATIHAN' => 'Menunggu',
            ],
        ];

        foreach ($data as $row) {
            DB::table('tr_prestasi_pelatihan_karyawan')->insert($row);
        }
    }
}
