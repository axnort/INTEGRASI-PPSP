<?php

namespace Database\Seeders\SDM;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class EvaluasiMandiriSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $today = Carbon::now();

        // Ambil item evaluasi mandiri dari DB
        $mstEvaluasiList = DB::table('mst_evaluasi_mandiri')->where('IS_DELETE', 0)->get();

        if ($mstEvaluasiList->isEmpty()) {
            return;
        }

        // 1. Seed Evaluasi Mandiri untuk Guru (0006)
        $idTrEvaluasiGuru = DB::table('tr_evaluasi_mandiri')->insertGetId([
            'NIP_KARYAWAN'                   => '0006', // Guru
            'TGL_EVALUASI_MANDIRI'           => $today->toDateTimeString(),
            'NIP_VALIDATOR_EVALUASI_MANDIRI' => '0005', // Waka Kurikulum
            'STATUS_EVAL_MANDIRI'            => 'Divalidasi',
        ]);

        $evaluasiGuruScores = [
            'Integritas & Etika Profesional' => ['nilai' => '95', 'catatan' => 'Sangat beretika dan disiplin saat mengajar.'],
            'Komitmen terhadap Organisasi'   => ['nilai' => '90', 'catatan' => 'Sering terlibat aktif di kepanitiaan sekolah.'],
            'Disiplin & Tanggung Jawab'      => ['nilai' => '85', 'catatan' => 'Selalu hadir sebelum kelas dimulai.'],
            'Kerjasama & Kolaborasi'         => ['nilai' => '92', 'catatan' => 'Mampu bekerja sama dengan tim rumpun RPL.'],
            'Inovasi & Pengembangan'         => ['nilai' => '88', 'catatan' => 'Mengembangkan modul ajar interaktif berbasis web.'],
        ];

        foreach ($mstEvaluasiList as $mstEval) {
            $scoreInfo = $evaluasiGuruScores[$mstEval->NAMA_KOMPETENSI_EVALUASI] ?? ['nilai' => '85', 'catatan' => 'Baik'];
            DB::table('dt_evaluasi_mandiri')->insert([
                'ID_MST_EVALUASI_MANDIRI' => $mstEval->ID_MST_EVALUASI_MANDIRI,
                'ID_TR_EVALUASI_MANDIRI'  => $idTrEvaluasiGuru,
                'NILAI_EVALUASI_MANDIRI'  => $scoreInfo['nilai'],
                'CATATAN_KHUSUS_EVALUASI' => $scoreInfo['catatan'],
                'REKOMENDASI_EVALUASI'    => 'Pertahankan kinerja baik ini.',
                'TINDAKLANJUT_EVALUASI'   => 'Lanjutkan inovasi media pengajaran.',
                'KETERANGAN_EVALUASI'     => 'Memuaskan',
            ]);
        }

        // 2. Seed Evaluasi Mandiri untuk Karyawan (0007) - Menunggu Validasi
        $idTrEvaluasiKaryawan = DB::table('tr_evaluasi_mandiri')->insertGetId([
            'NIP_KARYAWAN'                   => '0007', // Karyawan
            'TGL_EVALUASI_MANDIRI'           => $today->toDateTimeString(),
            'NIP_VALIDATOR_EVALUASI_MANDIRI' => null,
            'STATUS_EVAL_MANDIRI'            => 'Menunggu',
        ]);

        $evaluasiKaryawanScores = [
            'Integritas & Etika Profesional' => ['nilai' => '88', 'catatan' => 'Jujur dan dapat dipercaya dalam mengelola inventaris.'],
            'Komitmen terhadap Organisasi'   => ['nilai' => '85', 'catatan' => 'Mendukung program kerja Tata Usaha.'],
            'Disiplin & Tanggung Jawab'      => ['nilai' => '90', 'catatan' => 'Arsip dan surat tersusun rapi.'],
            'Kerjasama & Kolaborasi'         => ['nilai' => '80', 'catatan' => 'Baik dalam komunikasi antar staff.'],
            'Inovasi & Pengembangan'         => ['nilai' => '75', 'catatan' => 'Perlu pelatihan arsip digital modern.'],
        ];

        foreach ($mstEvaluasiList as $mstEval) {
            $scoreInfo = $evaluasiKaryawanScores[$mstEval->NAMA_KOMPETENSI_EVALUASI] ?? ['nilai' => '80', 'catatan' => 'Cukup'];
            DB::table('dt_evaluasi_mandiri')->insert([
                'ID_MST_EVALUASI_MANDIRI' => $mstEval->ID_MST_EVALUASI_MANDIRI,
                'ID_TR_EVALUASI_MANDIRI'  => $idTrEvaluasiKaryawan,
                'NILAI_EVALUASI_MANDIRI'  => $scoreInfo['nilai'],
                'CATATAN_KHUSUS_EVALUASI' => $scoreInfo['catatan'],
                'REKOMENDASI_EVALUASI'    => 'Tingkatkan keterampilan teknologi informasi.',
                'TINDAKLANJUT_EVALUASI'   => 'Ikuti bimtek pengelolaan kearsipan digital.',
                'KETERANGAN_EVALUASI'     => 'Cukup Memuaskan',
            ]);
        }
    }
}
