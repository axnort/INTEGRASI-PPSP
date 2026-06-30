<?php

namespace App;

enum Menu: string
{
    case DASHBOARD_SDM_READ = 'dashboard_sdm_read';
    case VALIDASI_QR = 'validasi_qr';

    // Jabatan
    case JABATAN_READ = 'jabatan_read';
    case JABATAN_CREATE = 'jabatan_create';
    case JABATAN_UPDATE = 'jabatan_update';
    case JABATAN_DELETE = 'jabatan_delete';

    // Unit
    case UNIT_READ = 'unit_read';
    case UNIT_CREATE = 'unit_create';
    case UNIT_UPDATE = 'unit_update';
    case UNIT_DELETE = 'unit_delete';

    // Karyawan
    case KARYAWAN_READ = 'karyawan_read';
    case KARYAWAN_CREATE = 'karyawan_create';
    case KARYAWAN_UPDATE = 'karyawan_update';
    case KARYAWAN_DELETE = 'karyawan_delete';
    case EXPORT_KARYAWAN = 'export_karyawan';
    case EXPORT_ID_CARD = 'export_id_card';

    // Jurnal Guru
    case JURNAL_GURU_READ = 'jurnal_guru_read';
    case JURNAL_GURU_CREATE = 'jurnal_guru_create';
    case JURNAL_GURU_UPDATE = 'jurnal_guru_update';
    case JURNAL_GURU_DELETE = 'jurnal_guru_delete';
    case EXPORT_JURNAL_GURU = 'export_jurnal_guru';
    case JURNAL_GURU_VALIDATE = 'jurnal_guru_validate';
    case JURNAL_GURU_REJECT = 'jurnal_guru_reject';
    case JURNAL_GURU_SIGN = 'jurnal_guru_sign';

    // Jurnal Manajemen
    case JURNAL_MANAJEMEN_READ = 'jurnal_manajemen_read';
    case JURNAL_MANAJEMEN_CREATE = 'jurnal_manajemen_create';
    case JURNAL_MANAJEMEN_UPDATE = 'jurnal_manajemen_update';
    case JURNAL_MANAJEMEN_DELETE = 'jurnal_manajemen_delete';
    case EXPORT_JURNAL_MANAJEMEN = 'export_jurnal_manajemen';
    case JURNAL_MANAJEMEN_VALIDATE = 'jurnal_manajemen_validate';
    case JURNAL_MANAJEMEN_REJECT = 'jurnal_manajemen_reject';
    case JURNAL_MANAJEMEN_SIGN = 'jurnal_manajemen_sign';

    // Jurnal Wali
    case JURNAL_WALI_READ = 'jurnal_wali_read';
    case JURNAL_WALI_CREATE = 'jurnal_wali_create';
    case JURNAL_WALI_UPDATE = 'jurnal_wali_update';
    case JURNAL_WALI_DELETE = 'jurnal_wali_delete';
    case EXPORT_JURNAL_WALI = 'export_jurnal_wali';
    case JURNAL_WALI_VALIDATE = 'jurnal_wali_validate';
    case JURNAL_WALI_REJECT = 'jurnal_wali_reject';
    case JURNAL_WALI_SIGN = 'jurnal_wali_sign';

    // Jurnal Karyawan
    case JURNAL_KARYAWAN_READ = 'jurnal_karyawan_read';
    case JURNAL_KARYAWAN_CREATE = 'jurnal_karyawan_create';
    case JURNAL_KARYAWAN_UPDATE = 'jurnal_karyawan_update';
    case JURNAL_KARYAWAN_DELETE = 'jurnal_karyawan_delete';
    case EXPORT_JURNAL_KARYAWAN = 'export_jurnal_karyawan';
    case JURNAL_KARYAWAN_VALIDATE = 'jurnal_karyawan_validate';
    case JURNAL_KARYAWAN_REJECT = 'jurnal_karyawan_reject';
    case JURNAL_KARYAWAN_SIGN = 'jurnal_karyawan_sign';

    // Evaluasi Mandiri
    case EVALUASI_MANDIRI_READ = 'evaluasi_mandiri_read';
    case EVALUASI_MANDIRI_CREATE = 'evaluasi_mandiri_create';
    case EVALUASI_MANDIRI_UPDATE = 'evaluasi_mandiri_update';
    case EVALUASI_MANDIRI_DELETE = 'evaluasi_mandiri_delete';
    case EXPORT_EVALUASI_MANDIRI = 'export_evaluasi_mandiri';
    case EVALUASI_MANDIRI_VALIDATE = 'evaluasi_mandiri_validate';
    case EVALUASI_MANDIRI_REJECT = 'evaluasi_mandiri_reject';
    case EVALUASI_MANDIRI_SIGN = 'evaluasi_mandiri_sign';

    // PKG
    case PKG_READ = 'pkg_read';
    case PKG_CREATE = 'pkg_create';
    case PKG_UPDATE = 'pkg_update';
    case PKG_DELETE = 'pkg_delete';
    case PKG_SIGN = 'pkg_sign';
    case EXPORT_PKG = 'export_pkg';
    case PKG_RANDOM_SCHEDULE = 'pkg_random_schedule';
    case PKG_ALL_SCHEDULE_READ = 'pkg_all_schedule_read';
    case GET_JADWAL_GURU = 'get_jadwal_guru';
    case GET_AVAILABLE_EVALUATOR = 'get_avaiable_evaluator';
    case PKG_UPDATE_SCHEDULE = 'pkg_update_schedule';
    case DELETE_SCHEDULE = 'delete_schedule';
    case CREATE_MANUAL_SCHEDULE = 'create_manual_schedule';
    case UPDATE_SINGLE_SCHEDULE = 'update_single_schedule';
    case GET_GURU = 'get_guru';

    // Sistem Informasi
    case SI_READ = 'si_read';
    case SI_CREATE = 'si_create';
    case SI_UPDATE = 'si_update';
    case SI_DELETE = 'si_delete';

    case SI_MENU_READ = 'si_menu_read';
    case SI_MENU_CREATE = 'si_menu_create';
    case SI_MENU_UPDATE = 'si_menu_update';
    case SI_MENU_DELETE = 'si_menu_delete';

    case ASSIGN_MENU = 'assign_menu';
    case ASSIGN_JABATAN = 'assign_jabatan';

    // Presensi Karyawan
    case PRESENSI_KARYAWAN_READ = 'presensi_karyawan_read';
    case PRESENSI_KARYAWAN_SAYA = 'presensi_karyawan_saya';
    case PRESENSI_KARYAWAN_CREATE = 'presensi_karyawan_create';
    case PRESENSI_KARYAWAN_UPDATE = 'presensi_karyawan_update';
    case PRESENSI_KARYAWAN_DELETE = 'presensi_karyawan_delete';
    case PRESENSI_KARYAWAN_VALIDASI = 'presensi_karyawan_validasi';
    case PRESENSI_KARYAWAN_REJECT = 'presensi_karyawan_reject';

    // Presensi Guru
    case PRESENSI_GURU_READ = 'presensi_guru_read';
    case PRESENSI_GURU_SAYA = 'presensi_guru_saya';
    case PRESENSI_GURU_CREATE = 'presensi_guru_create';
    case PRESENSI_GURU_UPDATE = 'presensi_guru_update';
    case PRESENSI_GURU_DELETE = 'presensi_guru_delete';
    case PRESENSI_GURU_VALIDASI = 'presensi_guru_validasi';
    case PRESENSI_GURU_REJECT = 'presensi_guru_reject';

    // Legacy Presensi
    case PRESENSI_SISWA_READ = 'presensi_siswa_read';
    case PRESENSI_SISWA_CREATE = 'presensi_siswa_create';

    // Izin
    case IJIN_SAYA_READ = 'ijin_saya_read';
    case IJIN_GURU_READ = 'ijin_guru_read';
    case IJIN_KARYAWAN_READ = 'ijin_karyawan_read';

    case IJIN_GURU_CREATE = 'ijin_guru_create';
    case IJIN_KARYAWAN_CREATE = 'ijin_karyawan_create';
    case IJIN_GURU_UPDATE = 'ijin_guru_update';
    case IJIN_KARYAWAN_UPDATE = 'ijin_karyawan_update';
    case IJIN_GURU_DELETE = 'ijin_guru_delete';
    case IJIN_KARYAWAN_DELETE = 'ijin_karyawan_delete';
    case IJIN_GURU_REVIEW = 'ijin_guru_review';
    case IJIN_KARYAWAN_REVIEW = 'ijin_karyawan_review';

    // Bukti
    case BUKTI_PELATIHAN_READ = 'bukti_pelatihan_read';
    case BUKTI_PELATIHAN_CREATE = 'bukti_pelatihan_create';
    case BUKTI_PELATIHAN_UPDATE = 'bukti_pelatihan_update';
    case BUKTI_PELATIHAN_DELETE = 'bukti_pelatihan_delete';
    case BUKTI_PELATIHAN_REVIEW = 'bukti_pelatihan_review';

    case BUKTI_PRESTASI_READ = 'bukti_prestasi_read';
    case BUKTI_PRESTASI_CREATE = 'bukti_prestasi_create';
    case BUKTI_PRESTASI_UPDATE = 'bukti_prestasi_update';
    case BUKTI_PRESTASI_DELETE = 'bukti_prestasi_delete';
    case BUKTI_PRESTASI_REVIEW = 'bukti_prestasi_review';

    // Master
    case MST_EVALUASI_MANDIRI_READ = 'mst_evaluasi_mandiri_read';
    case MST_EVALUASI_MANDIRI_CREATE = 'mst_evaluasi_mandiri_create';
    case MST_EVALUASI_MANDIRI_UPDATE = 'mst_evaluasi_mandiri_update';
    case MST_EVALUASI_MANDIRI_DELETE = 'mst_evaluasi_mandiri_delete';

    case MST_PKG_READ = 'mst_pkg_read';
    case MST_PKG_CREATE = 'mst_pkg_create';
    case MST_PKG_UPDATE = 'mst_pkg_update';
    case MST_PKG_DELETE = 'mst_pkg_delete';

    // Dokumen
    case DOKUMEN_KARYAWAN_READ = 'dokumen_karyawan_read';
    case DOKUMEN_KARYAWAN_CREATE = 'dokumen_karyawan_create';
    case DOKUMEN_KARYAWAN_DELETE = 'dokumen_karyawan_delete';
    case DOKUMEN_KARYAWAN_DOWNLOAD = 'dokumen_karyawan_download';
    // Logs
    case LOG_READ = 'log_read';
    case MY_LOG_READ = 'my_log_read';
    case ALL_LOG_READ = 'all_log_read';

    case DASHBOARD_PENGEMBANGAN_READ = 'dashboard_pengembangan_read';


    public function description(): string
    {
        return match ($this) {

            default => ucwords(str_replace('_', ' ', $this->value)),
        };
    }
}
