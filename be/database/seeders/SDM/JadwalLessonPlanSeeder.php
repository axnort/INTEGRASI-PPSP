<?php

namespace Database\Seeders\SDM;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class JadwalLessonPlanSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // 1. Seed Kelas (mst_kelas) jika belum ada
        DB::table('mst_kelas')->updateOrInsert(
            ['ID_KELAS' => 1],
            [
                'KODE_KELAS'   => 'XI-A',
                'IS_DELETE'    => 0,
                'KUOTA_KELAS'  => 36,
                'NIP_KARYAWAN' => '0006', // Guru Wali Kelas
            ]
        );

        // 2. Seed Mapel (mst_mapel) jika belum ada
        DB::table('mst_mapel')->updateOrInsert(
            ['KODE_MAPEL' => 'MP001'],
            [
                'NAMA_MAPEL' => 'Pemrograman Web',
                'JP'         => 4,
                'TOTAL_JP'   => 144,
                'FASE'       => 'F',
                'IS_DELETE'  => 0,
            ]
        );

        DB::table('mst_mapel')->updateOrInsert(
            ['KODE_MAPEL' => 'MP002'],
            [
                'NAMA_MAPEL' => 'Basis Data',
                'JP'         => 3,
                'TOTAL_JP'   => 108,
                'FASE'       => 'F',
                'IS_DELETE'  => 0,
            ]
        );

        // 3. Seed Jadwal Mengajar Guru (tr_jadwal)
        // Bersihkan jadwal untuk NIP 0006 agar idempotent
        DB::table('tr_jadwal')->where('NIP_KARYAWAN', '0006')->delete();

        $jadwals = [
            [
                'NIP_KARYAWAN'      => '0006',
                'KODE_MAPEL'        => 'MP001',
                'ID_KELAS'          => 1,
                'HARI_JADWAL'       => 'Senin',
                'TGL_JADWAL'        => '2026-06-01 00:00:00',
                'RUANGAN_MAPEL'     => 'Lab Komputer RPL 1',
                'JAM_MULAI_MAPEL'   => '08:00:00',
                'JAM_SELESAI_MAPEL' => '10:00:00',
                'IS_DELETE'         => 0,
                'IS_REPEAT'         => 1,
            ],
            [
                'NIP_KARYAWAN'      => '0006',
                'KODE_MAPEL'        => 'MP002',
                'ID_KELAS'          => 1,
                'HARI_JADWAL'       => 'Rabu',
                'TGL_JADWAL'        => '2026-06-03 00:00:00',
                'RUANGAN_MAPEL'     => 'Lab Komputer RPL 2',
                'JAM_MULAI_MAPEL'   => '10:30:00',
                'JAM_SELESAI_MAPEL' => '12:00:00',
                'IS_DELETE'         => 0,
                'IS_REPEAT'         => 1,
            ],
            [
                'NIP_KARYAWAN'      => '0006',
                'KODE_MAPEL'        => 'MP001',
                'ID_KELAS'          => 1,
                'HARI_JADWAL'       => 'Jumat',
                'TGL_JADWAL'        => '2026-06-05 00:00:00',
                'RUANGAN_MAPEL'     => 'Lab Komputer RPL 1',
                'JAM_MULAI_MAPEL'   => '08:00:00',
                'JAM_SELESAI_MAPEL' => '09:30:00',
                'IS_DELETE'         => 0,
                'IS_REPEAT'         => 1,
            ],
        ];

        foreach ($jadwals as $jadwal) {
            DB::table('tr_jadwal')->insert($jadwal);
        }

        // 4. Seed Lesson Plan Guru (tr_lesson_plan)
        $lessonPlans = [
            [
                'ID_LESSON_PLAN'            => 1,
                'KODE_MAPEL'                => 'MP001',
                'ID_KELAS'                  => 1,
                'TGL_MULAI_LESSON_PLAN'     => '2026-06-01 08:00:00',
                'TGL_SELESAI_LESSON_PLAN'   => '2026-06-01 10:00:00',
                'MATERI_PELAJARAN'          => 'Pengenalan Routing dan Controller pada Laravel',
                'STATUS_LESSON_PLAN'        => 'Disetujui',
                'NIP_VALIDATOR_LESSON_PLAN' => '0005', // Waka Kurikulum
            ],
            [
                'ID_LESSON_PLAN'            => 2,
                'KODE_MAPEL'                => 'MP002',
                'ID_KELAS'                  => 1,
                'TGL_MULAI_LESSON_PLAN'     => '2026-06-03 10:30:00',
                'TGL_SELESAI_LESSON_PLAN'   => '2026-06-03 12:00:00',
                'MATERI_PELAJARAN'          => 'Penjelasan Eloquent Relationships',
                'STATUS_LESSON_PLAN'        => 'Disetujui',
                'NIP_VALIDATOR_LESSON_PLAN' => '0005',
            ],
            [
                'ID_LESSON_PLAN'            => 3,
                'KODE_MAPEL'                => 'MP001',
                'ID_KELAS'                  => 1,
                'TGL_MULAI_LESSON_PLAN'     => '2026-06-05 08:00:00',
                'TGL_SELESAI_LESSON_PLAN'   => '2026-06-05 09:30:00',
                'MATERI_PELAJARAN'          => 'CRUD Operations using Laravel',
                'STATUS_LESSON_PLAN'        => 'Menunggu Persetujuan',
                'NIP_VALIDATOR_LESSON_PLAN' => null,
            ],
        ];

        foreach ($lessonPlans as $lp) {
            DB::table('tr_lesson_plan')->updateOrInsert(
                ['ID_LESSON_PLAN' => $lp['ID_LESSON_PLAN']],
                [
                    'KODE_MAPEL'                => $lp['KODE_MAPEL'],
                    'ID_KELAS'                  => $lp['ID_KELAS'],
                    'TGL_MULAI_LESSON_PLAN'     => $lp['TGL_MULAI_LESSON_PLAN'],
                    'TGL_SELESAI_LESSON_PLAN'   => $lp['TGL_SELESAI_LESSON_PLAN'],
                    'MATERI_PELAJARAN'          => $lp['MATERI_PELAJARAN'],
                    'STATUS_LESSON_PLAN'        => $lp['STATUS_LESSON_PLAN'],
                    'NIP_VALIDATOR_LESSON_PLAN' => $lp['NIP_VALIDATOR_LESSON_PLAN'],
                ]
            );
        }

        // 5. Seed Guru Mapel (guru_mapel) jika belum ada
        DB::table('guru_mapel')->updateOrInsert(
            ['ID_GURU_MAPEL' => 1],
            [
                'NIP_KARYAWAN' => '0005', // Waka Kurikulum
                'KODE_MAPEL'   => 'MP001',
            ]
        );

        DB::table('guru_mapel')->updateOrInsert(
            ['ID_GURU_MAPEL' => 2],
            [
                'NIP_KARYAWAN' => '0006', // Guru
                'KODE_MAPEL'   => 'MP001',
            ]
        );

        DB::table('guru_mapel')->updateOrInsert(
            ['ID_GURU_MAPEL' => 3],
            [
                'NIP_KARYAWAN' => '0006', // Guru
                'KODE_MAPEL'   => 'MP002',
            ]
        );
    }
}
