<?php

namespace App;

enum MenuKurikulum: string
{
    // Kurikulum
    case KURIKULUM_READ = 'kurikulum_read';
    case KURIKULUM_CREATE = 'kurikulum_create';
    case KURIKULUM_UPDATE = 'kurikulum_update';
    case KURIKULUM_DELETE = 'kurikulum_delete';
    case KURIKULUM_EXPORT = 'kurikulum_export';
    case KURIKULUM_VALIDATE = 'kurikulum_validate';
    case DASHBOARD_WAKA_READ = 'dashboard_waka_read';
    case DASHBOARD_GURU_READ = 'dashboard_guru_read';
    case DASHBOARD_WALI_READ = 'dashboard_wali_read';
    case DASHBOARD_PKL_READ = 'dashboard_pkl_read';
    case DASHBOARD_KEPSEK_READ = 'dashboard_kepsek_read';
    case DASHBOARD_SISWA_READ = 'dashboard_siswa_read';
    case SISWA_READ = 'siswa_read';
    case SISWA_CREATE = 'siswa_create';
    case SISWA_UPDATE = 'siswa_update';
    case SISWA_DELETE = 'siswa_delete';

    // Program Keahlian
    case PROGRAM_KEAHLIAN_READ = 'program_keahlian_read';
    case PROGRAM_KEAHLIAN_CREATE = 'program_keahlian_create';
    case PROGRAM_KEAHLIAN_UPDATE = 'program_keahlian_update';
    case PROGRAM_KEAHLIAN_DELETE = 'program_keahlian_delete';

    // Konsentrasi Keahlian
    case KONSENTRASI_KEAHLIAN_READ = 'konsentrasi_keahlian_read';
    case KONSENTRASI_KEAHLIAN_CREATE = 'konsentrasi_keahlian_create';
    case KONSENTRASI_KEAHLIAN_UPDATE = 'konsentrasi_keahlian_update';
    case KONSENTRASI_KEAHLIAN_DELETE = 'konsentrasi_keahlian_delete';

    // Mapel
    case MAPEL_READ = 'mapel_read';
    case MAPEL_CREATE = 'mapel_create';
    case MAPEL_UPDATE = 'mapel_update';
    case MAPEL_DELETE = 'mapel_delete';
    case MAPEL_DUPLICATE = 'mapel_duplicate';

    // Tingkat
    case TINGKAT_READ = 'tingkat_read';
    case TINGKAT_CREATE = 'tingkat_create';
    case TINGKAT_UPDATE = 'tingkat_update';
    case TINGKAT_DELETE = 'tingkat_delete';

    // Kelas
    case KELAS_READ = 'kelas_read';
    case KELAS_CREATE = 'kelas_create';
    case KELAS_UPDATE = 'kelas_update';
    case KELAS_DELETE = 'kelas_delete';
    case KELAS_WALI_READ = 'kelas_wali_read';

    // Capaian Pembelajaran
    case CP_READ = 'cp_read';
    case CP_CREATE = 'cp_create';
    case CP_UPDATE = 'cp_update';
    case CP_DELETE = 'cp_delete';
    case CP_EXPORT = 'cp_export';

    // Tujuan Pembelajaran
    case TP_READ = 'tp_read';
    case TP_CREATE = 'tp_create';
    case TP_UPDATE = 'tp_update';
    case TP_DELETE = 'tp_delete';
    case TP_EXPORT = 'tp_export';

    // Arah Tujuan Pembelajaran
    case ATP_READ = 'atp_read';
    case ATP_CREATE = 'atp_create';
    case ATP_UPDATE = 'atp_update';
    case ATP_DELETE = 'atp_delete';
    case ATP_EXPORT = 'atp_export';

    // Prota
    case PROTA_READ = 'prota_read';
    case PROTA_CREATE = 'prota_create';
    case PROTA_UPDATE = 'prota_update';
    case PROTA_DELETE = 'prota_delete';
    case PROTA_EXPORT = 'prota_export';
    case PROTA_VALIDATE = 'prota_validate';

    // Prosem
    case PROSEM_READ = 'prosem_read';
    case PROSEM_CREATE = 'prosem_create';
    case PROSEM_UPDATE = 'prosem_update';
    case PROSEM_DELETE = 'prosem_delete';
    case PROSEM_EXPORT = 'prosem_export';
    case PROSEM_VALIDATE = 'prosem_validate';

    // Kriteria Ketuntasan
    case KKTP_READ = 'kktp_read';
    case KKTP_CREATE = 'kktp_create';
    case KKTP_UPDATE = 'kktp_update';
    case KKTP_DELETE = 'kktp_delete';
    case KKTP_EXPORT = 'kktp_export';
    case KKTP_VALIDATE = 'kktp_validate';

    // Modul Ajar
    case MODUL_AJAR_READ = 'modul_ajar_read';
    case MODUL_AJAR_CREATE = 'modul_ajar_create';
    case MODUL_AJAR_UPDATE = 'modul_ajar_update';
    case MODUL_AJAR_DELETE = 'modul_ajar_delete';
    case MODUL_AJAR_EXPORT = 'modul_ajar_export';

    // Jadwal Pelajaran
    case JADWAL_READ = 'jadwal_read';
    case JADWAL_CREATE = 'jadwal_create';
    case JADWAL_UPDATE = 'jadwal_update';
    case JADWAL_DELETE = 'jadwal_delete';
    case JADWAL_EXPORT = 'jadwal_export';

    // Lesson Plan
    case LESSON_PLAN_READ = 'lesson_plan_read';
    case LESSON_PLAN_CREATE = 'lesson_plan_create';
    case LESSON_PLAN_UPDATE = 'lesson_plan_update';
    case LESSON_PLAN_DELETE = 'lesson_plan_delete';
    case LESSON_PLAN_EXPORT = 'lesson_plan_export';
    case LESSON_PLAN_VALIDATE = 'lesson_plan_validate';
    case REKAP_LESSON_PLAN = 'rekap_lesson_plan_export';

    // TA
    case TA_READ = 'ta_read';
    case TA_CREATE = 'ta_create';
    case TA_UPDATE = 'ta_update';
    case TA_DELETE = 'ta_delete';

    // Mitra PKL
    case MITRA_PKL_READ = 'mitra_pkl_read';
    case MITRA_PKL_CREATE = 'mitra_pkl_create';
    case MITRA_PKL_UPDATE = 'mitra_pkl_update';
    case MITRA_PKL_DELETE = 'mitra_pkl_delete';
    case MITRA_PKL_VALIDATE = 'mitra_pkl_validate';

    // Plot / Penempatan
    case GURU_MAPEL_READ = 'guru_mapel_read';
    case GURU_MAPEL_CREATE = 'guru_mapel_create';
    case GURU_MAPEL_UPDATE = 'guru_mapel_update';
    case GURU_MAPEL_DELETE = 'guru_mapel_delete';

    // Siswa Kelas
    case SISWA_KELAS_READ = 'siswa_kelas_read';
    case SISWA_KELAS_CREATE = 'siswa_kelas_create';
    case SISWA_KELAS_UPDATE = 'siswa_kelas_update';
    case SISWA_KELAS_DELETE = 'siswa_kelas_delete';

    // Nilai PKL
    case NILAI_SISWA_PKL_READ = 'nilai_pkl_read';
    case NILAI_SISWA_PKL_CREATE = 'nilai_pkl_create';
    case NILAI_SISWA_PKL_UPDATE = 'nilai_pkl_update';
    case NILAI_SISWA_PKL_DELETE = 'nilai_pkl_delete';
    case NILAI_SISWA_PKL_EXPORT = 'nilai_pkl_export';
    case NILAI_SISWA_PKL_VALIDATE = 'nilai_pkl_validate';
    case NILAI_SISWA_PKL_VERIFY = 'nilai_pkl_verify';

    // Rekap PKL
    case REKAP_PKL_READ = 'rekap_pkl_read';
    case REKAP_PKL_DELETE = 'rekap_pkl_delete';

    // Plot Siswa PKL
    case PKL_SISWA_READ = 'pkl_siswa_read';
    case PKL_SISWA_CREATE = 'pkl_siswa_create';
    case PKL_SISWA_UPDATE = 'pkl_siswa_update';
    case PKL_SISWA_DELETE = 'pkl_siswa_delete';
    case PKL_SISWA_EXPORT = 'pkl_siswa_export';

    // Coffeeshop
    case JADWAL_COFFEESHOP_READ = 'jadwal_coffeeshop_read';
    case PRESENSI_COFFEESHOP_LIST = 'presensi_coffeeshop_list';
    case NILAI_KINERJA_COFFEESHOP_READ = 'nilai_kinerja_coffeeshop_read';

    // Plot Guru Pembimbing PKL
    case PEMBIMBING_READ = 'pembimbing_read';
    case PEMBIMBING_CREATE = 'pembimbing_create';
    case PEMBIMBING_UPDATE = 'pembimbing_update';
    case PEMBIMBING_DELETE = 'pembimbing_delete';
    case ADD_SISWA_PKL = 'add_siswa_pkl';
    case REMOVE_SISWA_PKL = 'remove_siswa_pkl';

    // Presensi Siswa
    case REKAP_PRESENSI_SISWA_READ = 'rekap_presensi_siswa_read';
    case PRESENSI_SISWA_READ = 'presensi_siswa_read';
    case PRESENSI_SISWA_UPDATE = 'presensi_siswa_update';
    

    // Nilai
    case NILAI_SISWA_READ = 'nilai_siswa_read';
    case NILAI_SISWA_CREATE = 'nilai_siswa_create';
    case NILAI_SISWA_UPDATE = 'nilai_siswa_update';
    case NILAI_SISWA_DELETE = 'nilai_siswa_delete';

    // Rapor
    case RAPOR_READ = 'rapor_read'; 
    case RAPOR_UPDATE = 'rapor_update'; 
    case RAPOR_EXPORT = 'rapor_export'; 
    case RAPOR_PERKELAS_SEM_READ = 'rapor_perkelas_sem_read'; 
    case RAPOR_PERKELAS_SEM_EXPORT = 'rapor_perkelas_sem_export'; 

    public function description(): string
    {
        return match ($this) {
            default => ucwords(str_replace('_', ' ', $this->value)),
        };
    }
}
