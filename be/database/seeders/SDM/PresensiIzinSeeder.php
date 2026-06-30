<?php

namespace Database\Seeders\SDM;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class PresensiIzinSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $nips = ['0001', '0002', '0003', '0004', '0005', '0006', '0007'];
        $startDate = Carbon::now()->subDays(15);
        $endDate = Carbon::now();

        // Bersihkan data presensi dan cuti lama untuk NIP yang akan ditiup
        DB::table('tr_presensi_karyawan')->whereIn('NIP_KARYAWAN', $nips)->delete();
        DB::table('tr_ijin_cuti')->whereIn('NIP_KARYAWAN', $nips)->delete();

        // 1. Seed Presensi Karyawan
        foreach ($nips as $nip) {
            $currentDate = clone $startDate;
            while ($currentDate->lte($endDate)) {
                // Jangan seed di hari Sabtu dan Minggu
                if (!$currentDate->isWeekend()) {
                    // Randomize presensi status sesuai ketentuan: Divalidasi, Menunggu, Dihapus
                    $rand = rand(1, 100);
                    if ($rand <= 85) {
                        $status = 'Divalidasi';
                    } elseif ($rand <= 95) {
                        $status = 'Menunggu';
                    } else {
                        $status = 'Dihapus';
                    }

                    $masuk = $currentDate->copy()->setTime(7, rand(30, 59), rand(0, 59));
                    // 10% kemungkinan datang terlambat
                    if (rand(1, 10) === 1) {
                        $masuk = $currentDate->copy()->setTime(8, rand(0, 45), rand(0, 59));
                    }

                    $keluar = $currentDate->copy()->setTime(16, rand(0, 30), rand(0, 59));

                    DB::table('tr_presensi_karyawan')->insert([
                        'NIP_KARYAWAN'             => $nip,
                        'STATUS_PRESENSI_KARYAWAN' => $status,
                        'WAKTU_MASUK'              => $masuk->toDateTimeString(),
                        'WAKTU_KELUAR'             => $keluar->toDateTimeString(),
                    ]);
                }
                $currentDate->addDay();
            }
        }

        // 2. Seed Data Cuti / Izin
        $cutiData = [
            [
                'NIP_KARYAWAN'         => '0005', // Waka Kurikulum
                'TGL_AWAL'             => Carbon::now()->subDays(5)->setTime(8, 0),
                'TGL_SELESAI'          => Carbon::now()->subDays(3)->setTime(16, 0),
                'KETERANGAN_IJIN_CUTI' => 'Sakit (Demam Berdarah)',
                'LINK_BUKTI_IJIN_CUTI' => 'surat_keterangan_sakit_0005.pdf',
                'STATUS_IJIN_CUTI'     => 'Disetujui',
            ],
            [
                'NIP_KARYAWAN'         => '0006', // Guru
                'TGL_AWAL'             => Carbon::now()->addDays(2)->setTime(8, 0),
                'TGL_SELESAI'          => Carbon::now()->addDays(2)->setTime(16, 0),
                'KETERANGAN_IJIN_CUTI' => 'Izin Menghadiri Pernikahan Saudara Kandung',
                'LINK_BUKTI_IJIN_CUTI' => null,
                'STATUS_IJIN_CUTI'     => 'Menunggu',
            ],
            [
                'NIP_KARYAWAN'         => '0007', // Karyawan
                'TGL_AWAL'             => Carbon::now()->subDays(10)->setTime(8, 0),
                'TGL_SELESAI'          => Carbon::now()->subDays(10)->setTime(16, 0),
                'KETERANGAN_IJIN_CUTI' => 'Izin Acara Keluarga Mandiri',
                'LINK_BUKTI_IJIN_CUTI' => null,
                'STATUS_IJIN_CUTI'     => 'Disetujui',
            ],
        ];

        foreach ($cutiData as $cuti) {
            DB::table('tr_ijin_cuti')->insert([
                'NIP_KARYAWAN'         => $cuti['NIP_KARYAWAN'],
                'TGL_AWAL'             => $cuti['TGL_AWAL']->toDateTimeString(),
                'TGL_SELESAI'          => $cuti['TGL_SELESAI']->toDateTimeString(),
                'KETERANGAN_IJIN_CUTI' => $cuti['KETERANGAN_IJIN_CUTI'],
                'LINK_BUKTI_IJIN_CUTI' => $cuti['LINK_BUKTI_IJIN_CUTI'],
                'STATUS_IJIN_CUTI'     => $cuti['STATUS_IJIN_CUTI'],
            ]);
        }
    }
}
