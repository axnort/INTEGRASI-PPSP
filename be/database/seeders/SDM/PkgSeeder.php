<?php

namespace Database\Seeders\SDM;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class PkgSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $today = Carbon::now();

        // 1. Seed Academic Year (ref_ta) if it doesn't exist
        $kodeTa = DB::table('ref_ta')->insertGetId([
            'TA'         => '2025/2026',
            'SEMESTER'   => 'Ganjil',
            'IS_CURRENT' => 1,
        ]);

        // Ambil mst_pkg items
        $mstPkgList = DB::table('mst_pkg')->where('IS_DELETE', 0)->get();

        if ($mstPkgList->isEmpty()) {
            return;
        }

        // 2. Seed PKG untuk Guru (0006)
        $idTrPkg = DB::table('tr_pkg')->insertGetId([
            'NIP_KARYAWAN'      => '0006', // Guru
            'KODE_TA'           => $kodeTa,
            'TGL_TR_PKG'        => $today->toDateTimeString(),
            'NIP_EVALUATOR_PKG' => '0005', // Waka Kurikulum / Evaluator
            'CATATAN_EVALUATOR' => 'A', // Amat Baik
            'NIP_VALIDATOR_PKG' => '0004', // Kepala Sekolah
            'NILAI_AKHIR_PKG'   => 92.5,
            'STATUS_TR_PKG'     => 'Disetujui',
        ]);

        // Dummy kompetensi score map
        $pkgScores = [
            'Pedagogik'    => '92',
            'Kepribadian'  => '95',
            'Sosial'       => '90',
            'Profesional'  => '94',
            'Integritas'   => '96',
            'Disiplin'     => '88',
        ];

        foreach ($mstPkgList as $mstPkg) {
            $scoreVal = $pkgScores[$mstPkg->NAMA_KOMPETENSI_PKG] ?? '85';
            DB::table('dt_tr_pkg')->insert([
                'ID_TR_PKG'            => $idTrPkg,
                'ID_MST_PKG'           => $mstPkg->ID_MST_PKG,
                'NILAI_KOMPETENSI_PKG' => $scoreVal,
                'IS_VALID_PKG'         => 1,
            ]);
        }

        // 3. Seed PKG Guru (0006) - Menunggu Validasi Kepsek
        $idTrPkg2 = DB::table('tr_pkg')->insertGetId([
            'NIP_KARYAWAN'      => '0006',
            'KODE_TA'           => $kodeTa,
            'TGL_TR_PKG'        => $today->toDateTimeString(),
            'NIP_EVALUATOR_PKG' => '0005',
            'CATATAN_EVALUATOR' => 'B', // Baik
            'NIP_VALIDATOR_PKG' => null,
            'NILAI_AKHIR_PKG'   => 84.0,
            'STATUS_TR_PKG'     => 'Menunggu',
        ]);

        $pkgScores2 = [
            'Pedagogik'    => '82',
            'Kepribadian'  => '85',
            'Sosial'       => '84',
            'Profesional'  => '86',
            'Integritas'   => '88',
            'Disiplin'     => '80',
        ];

        foreach ($mstPkgList as $mstPkg) {
            $scoreVal = $pkgScores2[$mstPkg->NAMA_KOMPETENSI_PKG] ?? '80';
            DB::table('dt_tr_pkg')->insert([
                'ID_TR_PKG'            => $idTrPkg2,
                'ID_MST_PKG'           => $mstPkg->ID_MST_PKG,
                'NILAI_KOMPETENSI_PKG' => $scoreVal,
                'IS_VALID_PKG'         => 1,
            ]);
        }
    }
}
