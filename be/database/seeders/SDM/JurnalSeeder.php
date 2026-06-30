<?php

namespace Database\Seeders\SDM;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class JurnalSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $today = Carbon::now();

        // Pastikan lesson plan 1 dan 2 ada untuk menghindari error foreign key
        DB::table('tr_lesson_plan')->updateOrInsert(
            ['ID_LESSON_PLAN' => 1],
            [
                'MATERI_PELAJARAN' => 'Pengenalan Routing dan Controller pada Laravel',
                'STATUS_LESSON_PLAN' => 'Divalidasi',
                'TGL_MULAI_LESSON_PLAN' => '2026-06-01 08:00:00',
                'TGL_SELESAI_LESSON_PLAN' => '2026-06-01 10:00:00',
            ]
        );
        DB::table('tr_lesson_plan')->updateOrInsert(
            ['ID_LESSON_PLAN' => 2],
            [
                'MATERI_PELAJARAN' => 'Penjelasan Eloquent Relationships',
                'STATUS_LESSON_PLAN' => 'Divalidasi',
                'TGL_MULAI_LESSON_PLAN' => '2026-06-08 10:00:00',
                'TGL_SELESAI_LESSON_PLAN' => '2026-06-08 12:00:00',
            ]
        );

        // 1. Seed Jurnal Mengajar Guru
        $idJurnalMengajar = DB::table('tr_jurnal_mengajar')->insertGetId([
            'NIP_KARYAWAN'             => '0006', // Guru
            'KETUGASAN_GURU'           => 'Mengajar Pemrograman Web',
            'MINGGU_KE'                => 'Minggu 1 Juni 2026',
            'TGL_PENYERAHAN'           => $today->toDateTimeString(),
            'NIP_VALIDATOR_PENGAJARAN' => '0005', // Waka Kurikulum
            'STATUS_JURNAL_MENGAJAR'   => 'Divalidasi',
        ]);

        DB::table('dt_jurnal_harian_guru')->insert([
            'ID_JURNAL_MENGAJAR'    => $idJurnalMengajar,
            'ID_LESSON_PLAN'        => 1, // Exists in DB
            'DT_TGL_JURNAL_GURU'    => $today->toDateString() . ' 08:00:00',
            'DT_WAKTU_MULAI_GURU'   => '08:00:00',
            'DT_WAKTU_SELESAI_GURU' => '10:00:00',
            'DT_KEGIATAN_GURU'      => 'Pengenalan Routing dan Controller pada Laravel',
            'DT_INDIKATOR_GURU'     => 'Siswa mampu memahami konsep Routing',
            'DT_TARGET_GURU'        => '90% siswa menyelesaikan modul praktikum',
            'DT_KENDALA_GURU'       => 'Beberapa komputer lab lambat',
            'DT_SOLUSI_GURU'        => 'Siswa melakukan pairing programming',
            'DT_KET_GURU'           => 'Berjalan lancar',
        ]);

        // Jurnal Mengajar Guru yang Menunggu Validasi
        $idJurnalMengajar2 = DB::table('tr_jurnal_mengajar')->insertGetId([
            'NIP_KARYAWAN'             => '0006',
            'KETUGASAN_GURU'           => 'Mengajar Database',
            'MINGGU_KE'                => 'Minggu 2 Juni 2026',
            'TGL_PENYERAHAN'           => $today->toDateTimeString(),
            'NIP_VALIDATOR_PENGAJARAN' => null,
            'STATUS_JURNAL_MENGAJAR'   => 'Menunggu',
        ]);

        DB::table('dt_jurnal_harian_guru')->insert([
            'ID_JURNAL_MENGAJAR'    => $idJurnalMengajar2,
            'ID_LESSON_PLAN'        => 2,
            'DT_TGL_JURNAL_GURU'    => $today->toDateString() . ' 10:30:00',
            'DT_WAKTU_MULAI_GURU'   => '10:30:00',
            'DT_WAKTU_SELESAI_GURU' => '12:00:00',
            'DT_KEGIATAN_GURU'      => 'Penjelasan Eloquent Relationships',
            'DT_INDIKATOR_GURU'     => 'Siswa memahami One-to-Many relationship',
            'DT_TARGET_GURU'        => '80% siswa dapat mengimplementasikan relasi',
            'DT_KENDALA_GURU'       => 'Tidak ada kendala berarti',
            'DT_SOLUSI_GURU'        => '-',
            'DT_KET_GURU'           => 'Semua siswa hadir',
        ]);

        // 2. Seed Jurnal Wali Kelas
        $idJurnalWali = DB::table('tr_jurnal_walikelas')->insertGetId([
            'NIP_KARYAWAN'        => '0006', // Guru (Wali Kelas)
            'KETUGASAN_WALI'      => 'Perwalian Kelas XI RPL',
            'MINGGU_WALI'         => 'Minggu 1 Juni 2026',
            'TGL_PENYERAHAN_WALI' => $today->toDateString(),
            'NIP_VALIDATOR_WALI'  => '0005', // Waka Kurikulum
            'STATUS_JURNAL_WALI'  => 'Divalidasi',
        ]);

        DB::table('dt_jurnal_walikelas')->insert([
            'ID_JURNAL_WALI'     => $idJurnalWali,
            'DT_TGL_JURNAL_WALI' => $today->toDateString() . ' 07:00:00',
            'DT_PROGRAM_WALI'    => 'Pembinaan Karakter Siswa',
            'DT_KEGIATAN_WALI'   => 'Briefing kedisiplinan dan kebersihan kelas',
            'DT_INDIKATOR_WALI'  => 'Siswa mengerti pentingnya menjaga kebersihan',
            'DT_SASARAN_WALI'    => 'Siswa Kelas XI RPL',
            'DT_TARGET_WALI'     => 'Seluruh siswa kelas XI RPL hadir tepat waktu',
            'DT_KENDALA_WALI'    => '1 siswa terlambat karena motor mogok',
            'DT_SARAN_WALI'      => 'Disarankan berangkat lebih awal',
            'DT_SOLUSI_WALI'     => 'Diberi pembinaan persuasif',
            'DT_KET_WALI'        => 'Kelas bersih dan rapi',
        ]);

        // 3. Seed Jurnal Karyawan
        $idJurnalKaryawan = DB::table('tr_jurnal_karyawan')->insertGetId([
            'NIP_KARYAWAN'            => '0007', // Karyawan
            'KETUGASAN_KARYAWAN'      => 'Administrasi Tata Usaha',
            'MINGGU_KARYAWAN'         => 'Minggu 1 Juni 2026',
            'TGL_PENYERAHAN_KARYAWAN' => $today->toDateTimeString(),
            'NIP_VALIDATOR_KARYAWAN'  => '0003', // Operator / Lead
            'STATUS_J_KARYAWAN'       => 'Divalidasi',
        ]);

        DB::table('dt_jurnal_karyawan')->insert([
            'ID_TR_JURNAL_KARYAWAN'        => $idJurnalKaryawan,
            'TGL_DT_KARYAWAN'              => $today->toDateString() . ' 08:30:00',
            'WAKTU_MULAI_KARYAWAN'         => '08:30:00',
            'WAKTU_SELESAI_KARYAWAN'       => '11:30:00',
            'KEGIATAN_KARYAWAN'            => 'Arsip Surat Masuk dan Keluar Sekolah',
            'INDIKATOR_KARYAWAN'           => 'Surat ter-arsip secara digital',
            'STATUS_KEGIATAN_KARYAWAN'     => 'Selesai',
            'SARAN_KEGIATAN_KARYAWAN'      => 'Tingkatkan scanner surat',
            'SOLUSI_KEGIATAN_KARYAWAN'     => '-',
            'KETERANGAN_KEGIATAN_KARYAWAN' => 'Sebanyak 15 surat berhasil diinput',
        ]);

        // Jurnal Karyawan Menunggu Validasi
        $idJurnalKaryawan2 = DB::table('tr_jurnal_karyawan')->insertGetId([
            'NIP_KARYAWAN'            => '0007',
            'KETUGASAN_KARYAWAN'      => 'Pelayanan Inventaris',
            'MINGGU_KARYAWAN'         => 'Minggu 2 Juni 2026',
            'TGL_PENYERAHAN_KARYAWAN' => $today->toDateTimeString(),
            'NIP_VALIDATOR_KARYAWAN'  => null,
            'STATUS_J_KARYAWAN'       => 'Menunggu',
        ]);

        DB::table('dt_jurnal_karyawan')->insert([
            'ID_TR_JURNAL_KARYAWAN'        => $idJurnalKaryawan2,
            'TGL_DT_KARYAWAN'              => $today->toDateString() . ' 13:00:00',
            'WAKTU_MULAI_KARYAWAN'         => '13:00:00',
            'WAKTU_SELESAI_KARYAWAN'       => '15:00:00',
            'KEGIATAN_KARYAWAN'            => 'Stock opname inventaris kantor',
            'INDIKATOR_KARYAWAN'           => 'Mengetahui kondisi barang inventaris',
            'STATUS_KEGIATAN_KARYAWAN'     => 'Dalam Proses',
            'SARAN_KEGIATAN_KARYAWAN'      => 'Perlu barcode scanner untuk efisiensi',
            'SOLUSI_KEGIATAN_KARYAWAN'     => '-',
            'KETERANGAN_KEGIATAN_KARYAWAN' => 'Opname ruang tata usaha selesai',
        ]);

        // 4. Seed Jurnal Manajemen
        $idJurnalManajemen = DB::table('tr_jurnal_manajemen')->insertGetId([
            'NIP_KARYAWAN'             => '0005', // Waka Kurikulum (Manajemen)
            'KETUGASAN_MANAJEMEN'      => 'Manajemen Kurikulum Sekolah',
            'MINGGU_MANAJEMEN'         => 'Minggu 1 Juni 2026',
            'TGL_PENYERAHAN_MANAJEMEN' => $today->toDateString(),
            'NIP_VALIDATOR_MANAJEMEN'  => '0004', // Kepala Sekolah
            'STATUS_JURNAL_MANAJEMEN'  => 'Divalidasi',
        ]);

        DB::table('dt_jurnal_manajemen')->insert([
            'ID_JURNAL_MANAJEMEN'     => $idJurnalManajemen,
            'DT_TGL_JURNAL_MANAJEMEN' => $today->toDateString() . ' 09:00:00',
            'DT_PROGRAM_MANAJEMEN'    => 'Penyusunan Rapor Semester Ganjil',
            'DT_KEGIATAN_MANAJEMEN'   => 'Rapat koordinasi bersama para wali kelas',
            'DT_INDIKATOR_MANAJEMEN'  => 'Wali kelas paham pengisian rapor baru',
            'DT_SASARAN_MANAJEMEN'    => 'Wali Kelas XI dan XII',
            'DT_TARGET_MANAJEMEN'     => 'Format rapor final disepakati',
            'DT_KENDALA_MANAJEMEN'    => 'Ada perbedaan persepsi bobot nilai',
            'DT_SARAN_MANAJEMEN'      => 'Buat panduan tertulis bobot nilai',
            'DT_SOLUSI_MANAJEMEN'     => 'Musyawarah mufakat dipimpin Kepsek',
            'DT_KET_MANAJEMEN'        => 'Dihadiri seluruh wali kelas',
        ]);
    }
}
