<?php

namespace Database\Seeders;

use App\MenuKurikulum;
use App\Models\SI;
use App\Models\SiMenu;
use App\Models\JabatanStr;
use App\Models\JabatanMenu;
use Illuminate\Database\Seeder;

class KurikulumRoleMenuSeeder extends Seeder
{
    public function run(): void
    {
        $si = SI::firstOrCreate(
            ['NAMA_SI' => 'KRK'],
            [
                'DESKRIPSI_SI' => 'Kurikulum',
                'IS_DELETE' => 0,
            ]
        );

        foreach (MenuKurikulum::cases() as $menu) {
            SiMenu::firstOrCreate(
                [
                    'ID_SI' => $si->ID_SI,
                    'NAMA_MENU' => $menu->value,
                ],
                [
                    'DESKRIPSI_MENU' => $menu->description(),
                    'IS_DELETE' => 0,
                ]
            );
        }

        $menus = SiMenu::where('ID_SI', $si->ID_SI)->get();

        $map = [
            'Kepala Sekolah' => [
                MenuKurikulum::DASHBOARD_KEPSEK_READ,

                MenuKurikulum::KURIKULUM_READ,
                MenuKurikulum::KURIKULUM_EXPORT,
                MenuKurikulum::KURIKULUM_VALIDATE,

                MenuKurikulum::SISWA_READ,

                MenuKurikulum::PROGRAM_KEAHLIAN_READ,
                MenuKurikulum::KONSENTRASI_KEAHLIAN_READ,

                MenuKurikulum::MAPEL_READ,

                MenuKurikulum::JADWAL_READ, 
                
                MenuKurikulum::CP_READ,
                MenuKurikulum::CP_EXPORT,

                MenuKurikulum::TP_READ,
                MenuKurikulum::TP_EXPORT,

                MenuKurikulum::ATP_READ,
                MenuKurikulum::ATP_EXPORT,

                MenuKurikulum::PROTA_READ,
                MenuKurikulum::PROTA_EXPORT,
                MenuKurikulum::PROTA_VALIDATE,

                MenuKurikulum::PROSEM_READ,
                MenuKurikulum::PROSEM_EXPORT,
                MenuKurikulum::PROSEM_VALIDATE,

                MenuKurikulum::KKTP_READ,
                MenuKurikulum::KKTP_EXPORT,
                MenuKurikulum::KKTP_VALIDATE,

                MenuKurikulum::MODUL_AJAR_READ,
                MenuKurikulum::MODUL_AJAR_EXPORT,

                MenuKurikulum::LESSON_PLAN_READ,
                MenuKurikulum::LESSON_PLAN_EXPORT,
                MenuKurikulum::LESSON_PLAN_VALIDATE,
                MenuKurikulum::REKAP_LESSON_PLAN, 
            ],

            'Waka Kurikulum' => [
                MenuKurikulum::DASHBOARD_WAKA_READ,

                MenuKurikulum::KURIKULUM_READ,
                MenuKurikulum::KURIKULUM_CREATE,
                MenuKurikulum::KURIKULUM_UPDATE,
                MenuKurikulum::KURIKULUM_DELETE,
                MenuKurikulum::KURIKULUM_EXPORT,

                MenuKurikulum::SISWA_READ,
                MenuKurikulum::SISWA_CREATE,
                MenuKurikulum::SISWA_UPDATE,
                MenuKurikulum::SISWA_DELETE,

                MenuKurikulum::PROGRAM_KEAHLIAN_READ,
                MenuKurikulum::PROGRAM_KEAHLIAN_CREATE,
                MenuKurikulum::PROGRAM_KEAHLIAN_UPDATE,
                MenuKurikulum::PROGRAM_KEAHLIAN_DELETE,

                MenuKurikulum::KONSENTRASI_KEAHLIAN_READ,
                MenuKurikulum::KONSENTRASI_KEAHLIAN_CREATE,
                MenuKurikulum::KONSENTRASI_KEAHLIAN_UPDATE,
                MenuKurikulum::KONSENTRASI_KEAHLIAN_DELETE,

                MenuKurikulum::MAPEL_READ,
                MenuKurikulum::MAPEL_CREATE,
                MenuKurikulum::MAPEL_UPDATE,
                MenuKurikulum::MAPEL_DELETE,
                MenuKurikulum::MAPEL_DUPLICATE,

                MenuKurikulum::TINGKAT_READ,
                MenuKurikulum::TINGKAT_CREATE,
                MenuKurikulum::TINGKAT_UPDATE,
                MenuKurikulum::TINGKAT_DELETE,

                MenuKurikulum::KELAS_READ,
                MenuKurikulum::KELAS_CREATE,
                MenuKurikulum::KELAS_UPDATE,
                MenuKurikulum::KELAS_DELETE,
                MenuKurikulum::KELAS_WALI_READ,

                MenuKurikulum::SISWA_KELAS_CREATE, 

                MenuKurikulum::JADWAL_READ,
                MenuKurikulum::JADWAL_CREATE,
                MenuKurikulum::JADWAL_UPDATE,
                MenuKurikulum::JADWAL_DELETE,
                MenuKurikulum::JADWAL_EXPORT,

                MenuKurikulum::LESSON_PLAN_READ,
                MenuKurikulum::REKAP_LESSON_PLAN, 

                MenuKurikulum::TA_READ,
                MenuKurikulum::TA_CREATE,
                MenuKurikulum::TA_UPDATE,
                MenuKurikulum::TA_DELETE,
            ],

            'Guru' => [
                MenuKurikulum::DASHBOARD_GURU_READ,

                MenuKurikulum::SISWA_READ,

                MenuKurikulum::KELAS_READ,
                MenuKurikulum::KELAS_WALI_READ,

                MenuKurikulum::MAPEL_READ,
                MenuKurikulum::GURU_MAPEL_READ,

                MenuKurikulum::CP_READ,
                MenuKurikulum::CP_CREATE,
                MenuKurikulum::CP_UPDATE,
                MenuKurikulum::CP_DELETE,
                MenuKurikulum::CP_EXPORT,

                MenuKurikulum::TP_READ,
                MenuKurikulum::TP_CREATE,
                MenuKurikulum::TP_UPDATE,
                MenuKurikulum::TP_DELETE,
                MenuKurikulum::TP_EXPORT,

                MenuKurikulum::ATP_READ,
                MenuKurikulum::ATP_CREATE,
                MenuKurikulum::ATP_UPDATE,
                MenuKurikulum::ATP_DELETE,
                MenuKurikulum::ATP_EXPORT,

                MenuKurikulum::PROTA_READ,
                MenuKurikulum::PROTA_CREATE,
                MenuKurikulum::PROTA_UPDATE,
                MenuKurikulum::PROTA_DELETE,
                MenuKurikulum::PROTA_EXPORT,

                MenuKurikulum::PROSEM_READ,
                MenuKurikulum::PROSEM_CREATE,
                MenuKurikulum::PROSEM_UPDATE,
                MenuKurikulum::PROSEM_DELETE,
                MenuKurikulum::PROSEM_EXPORT,

                MenuKurikulum::KKTP_READ,
                MenuKurikulum::KKTP_CREATE,
                MenuKurikulum::KKTP_UPDATE,
                MenuKurikulum::KKTP_DELETE,
                MenuKurikulum::KKTP_EXPORT,

                MenuKurikulum::MODUL_AJAR_READ,
                MenuKurikulum::MODUL_AJAR_CREATE,
                MenuKurikulum::MODUL_AJAR_UPDATE,
                MenuKurikulum::MODUL_AJAR_DELETE,
                MenuKurikulum::MODUL_AJAR_EXPORT,

                MenuKurikulum::LESSON_PLAN_READ,
                MenuKurikulum::LESSON_PLAN_CREATE,
                MenuKurikulum::LESSON_PLAN_UPDATE,
                MenuKurikulum::LESSON_PLAN_DELETE,
                MenuKurikulum::LESSON_PLAN_EXPORT,
                MenuKurikulum::REKAP_LESSON_PLAN,

                MenuKurikulum::NILAI_SISWA_READ,
                MenuKurikulum::NILAI_SISWA_CREATE,
                MenuKurikulum::NILAI_SISWA_UPDATE,
                MenuKurikulum::NILAI_SISWA_DELETE,

                MenuKurikulum::PRESENSI_SISWA_READ,
                MenuKurikulum::PRESENSI_SISWA_UPDATE,

                MenuKurikulum::JADWAL_COFFEESHOP_READ,
                MenuKurikulum::PRESENSI_COFFEESHOP_LIST,
                MenuKurikulum::NILAI_KINERJA_COFFEESHOP_READ,
            ],

            'Wali Kelas' => [
                MenuKurikulum::DASHBOARD_WALI_READ,

                MenuKurikulum::SISWA_READ,

                MenuKurikulum::KELAS_READ,
                MenuKurikulum::KELAS_WALI_READ,
                MenuKurikulum::SISWA_KELAS_READ,

                MenuKurikulum::NILAI_SISWA_READ,

                MenuKurikulum::REKAP_PRESENSI_SISWA_READ,

                MenuKurikulum::RAPOR_READ,
                MenuKurikulum::RAPOR_UPDATE,
                MenuKurikulum::RAPOR_EXPORT,
                MenuKurikulum::RAPOR_PERKELAS_SEM_READ,
                MenuKurikulum::RAPOR_PERKELAS_SEM_EXPORT,
            ],

            'Siswa' => [
                MenuKurikulum::DASHBOARD_SISWA_READ,

                MenuKurikulum::JADWAL_READ,

                MenuKurikulum::NILAI_SISWA_READ,

                MenuKurikulum::PRESENSI_SISWA_READ,

                MenuKurikulum::RAPOR_READ,
                MenuKurikulum::RAPOR_PERKELAS_SEM_READ,
            ],

            'Koordinator PKL' => [
                MenuKurikulum::PKL_SISWA_READ,
                MenuKurikulum::PKL_SISWA_EXPORT,
                MenuKurikulum::PKL_SISWA_CREATE, 
                MenuKurikulum::PKL_SISWA_DELETE,
                MenuKurikulum::PKL_SISWA_UPDATE,

                MenuKurikulum::MITRA_PKL_CREATE,
                MenuKurikulum::MITRA_PKL_DELETE,
                MenuKurikulum::MITRA_PKL_READ,
                MenuKurikulum::MITRA_PKL_UPDATE,
                MenuKurikulum::MITRA_PKL_VALIDATE,

                MenuKurikulum::PEMBIMBING_CREATE,
                MenuKurikulum::PEMBIMBING_DELETE,
                MenuKurikulum::PEMBIMBING_READ,
                MenuKurikulum::PEMBIMBING_UPDATE,

                MenuKurikulum::NILAI_SISWA_PKL_CREATE,
                MenuKurikulum::NILAI_SISWA_PKL_DELETE,
                MenuKurikulum::NILAI_SISWA_PKL_EXPORT, 
                MenuKurikulum::NILAI_SISWA_PKL_UPDATE,
                MenuKurikulum::NILAI_SISWA_PKL_READ,
                MenuKurikulum::NILAI_SISWA_PKL_VERIFY,

                MenuKurikulum::REKAP_PKL_READ, 
                MenuKurikulum::REKAP_PKL_DELETE, 
            ],

            'Guru Pembimbing' => [
                MenuKurikulum::PKL_SISWA_READ,
                MenuKurikulum::PKL_SISWA_EXPORT,

                MenuKurikulum::NILAI_SISWA_PKL_READ,
                MenuKurikulum::NILAI_SISWA_PKL_VALIDATE,
                MenuKurikulum::PEMBIMBING_READ,
            ],
        ];

        foreach ($map as $roleName => $menuNames) {
            $jabatan = JabatanStr::firstWhere('DESKRIPSI_JABATAN', $roleName);

            if (! $jabatan) {
                continue;
            }

            foreach ($menuNames as $menuName) {
                $siMenu = $menus->firstWhere('NAMA_MENU', $menuName);

                if (! $siMenu) {
                    continue;
                }

                JabatanMenu::firstOrCreate([
                    'ID_JABATAN' => $jabatan->ID_JABATAN,
                    'ID_SI_ROLE_MENU' => $siMenu->ID_SI_ROLE_MENU,
                ]);
            }
        }
    }
}
