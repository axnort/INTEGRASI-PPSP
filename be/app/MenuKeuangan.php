<?php

namespace App;

enum MenuKeuangan: string
{
    // Dashboard Keuangan & RKT
    case DASHBOARD_KEUANGAN_READ = 'dashboard_keuangan_read';
    case DASHBOARD_RKT_READ = 'dashboard_rkt_read';

    // Tahun Anggaran
    case TAHUN_ANGGARAN_READ = 'tahun_anggaran_read';
    case TAHUN_ANGGARAN_CREATE = 'tahun_anggaran_create';
    case TAHUN_ANGGARAN_UPDATE = 'tahun_anggaran_update';
    case TAHUN_ANGGARAN_DELETE = 'tahun_anggaran_delete';

    // Tahun Akademik
    case TAHUN_AKADEMIK_READ = 'tahun_akademik_read';
    case TAHUN_AKADEMIK_CREATE = 'tahun_akademik_create';
    case TAHUN_AKADEMIK_UPDATE = 'tahun_akademik_update';
    case TAHUN_AKADEMIK_DELETE = 'tahun_akademik_delete';

    // Chart of Account (COA)
    case COA_READ = 'coa_read';
    case COA_CREATE = 'coa_create';
    case COA_UPDATE = 'coa_update';
    case COA_DELETE = 'coa_delete';
    case COA_EXPORT = 'coa_export';

    // Jenis Tarif
    case JENIS_TARIF_READ = 'jenis_tarif_read';
    case JENIS_TARIF_CREATE = 'jenis_tarif_create';
    case JENIS_TARIF_UPDATE = 'jenis_tarif_update';
    case JENIS_TARIF_DELETE = 'jenis_tarif_delete';
    case JENIS_TARIF_EXPORT = 'jenis_tarif_export';

    // Tarif
    case TARIF_READ = 'tarif_read';
    case TARIF_CREATE = 'tarif_create';
    case TARIF_UPDATE = 'tarif_update';
    case TARIF_DELETE = 'tarif_delete';
    case TARIF_EXPORT = 'tarif_export';

    // Rencana Kegiatan dan Anggaran (RKA)
    case RKA_READ = 'rka_read';
    case RKA_CREATE = 'rka_create';
    case RKA_UPDATE = 'rka_update';
    case RKA_DELETE = 'rka_delete';
    case RKA_EXPORT = 'rka_export';
    case RKA_VERIFY = 'rka_verify';

    // Kegiatan
    case KEGIATAN_READ = 'kegiatan_read';
    case KEGIATAN_SEARCH = 'kegiatan_search';
    case KEGIATAN_CREATE = 'kegiatan_create';
    case KEGIATAN_UPDATE = 'kegiatan_update';
    case KEGIATAN_DELETE = 'kegiatan_delete';
    case KEGIATAN_EXPORT = 'kegiatan_export';

    // Rencana Kerja Tahunan (RKT)
    case RKT_READ = 'rkt_read';
    case RKT_SEARCH = 'rkt_search';
    case RKT_CREATE = 'rkt_create';
    case RKT_UPDATE = 'rkt_update';
    case RKT_DELETE = 'rkt_delete';
    case RKT_EXPORT = 'rkt_export';
    case RKT_VERIFY = 'rkt_verify';

    // Evaluasi RKT
    case EVALUASI_RKT_READ = 'evaluasi_rkt_read';
    case EVALUASI_RKT_CREATE = 'evaluasi_rkt_create';
    case EVALUASI_RKT_UPDATE = 'evaluasi_rkt_update';
    case EVALUASI_RKT_DELETE = 'evaluasi_rkt_delete';
    case EVALUASI_RKT_EXPORT = 'evaluasi_rkt_export';
    case EVALUASI_RKT_VERIFY = 'evaluasi_rkt_verify';

    // Sumber Dana
    case SUMBER_DANA_READ = 'sumber_dana_read';
    case SUMBER_DANA_CREATE = 'sumber_dana_create';
    case SUMBER_DANA_UPDATE = 'sumber_dana_update';
    case SUMBER_DANA_DELETE = 'sumber_dana_delete';

    // Format Penilaian Diri (FPD)
    case FPD_READ = 'fpd_read';
    case FPD_SEARCH = 'fpd_search';
    case FPD_CREATE = 'fpd_create';
    case FPD_UPDATE = 'fpd_update';
    case FPD_DELETE = 'fpd_delete';
    case FPD_EXPORT = 'fpd_export';
    case FPD_VERIFY = 'fpd_verify';

    // Pencatatan Penerimaan
    case PENERIMAAN_READ = 'penerimaan_read';
    case PENERIMAAN_CREATE = 'penerimaan_create';
    case PENERIMAAN_UPDATE = 'penerimaan_update';
    case PENERIMAAN_DELETE = 'penerimaan_delete';
    case PENERIMAAN_EXPORT = 'penerimaan_export';

    // Tagihan Siswa
    case TAGIHAN_SISWA_READ = 'tagihan_siswa_read';
    case TAGIHAN_SISWA_CREATE = 'tagihan_siswa_create';
    case TAGIHAN_SISWA_UPDATE = 'tagihan_siswa_update';
    case TAGIHAN_SISWA_DELETE = 'tagihan_siswa_delete';
    case TAGIHAN_SISWA_EXPORT = 'tagihan_siswa_export';
    case TAGIHAN_SISWA_BAYAR = 'tagihan_siswa_bayar';
    case TAGIHAN_SISWA_RIWAYAT = 'tagihan_siswa_riwayat';
    case TAGIHAN_SISWA_VERIFY = 'tagihan_siswa_verify';

    // Jenis Tagihan
    case JENIS_TAGIHAN_READ = 'jenis_tagihan_read';
    case JENIS_TAGIHAN_CREATE = 'jenis_tagihan_create';
    case JENIS_TAGIHAN_UPDATE = 'jenis_tagihan_update';
    case JENIS_TAGIHAN_DELETE = 'jenis_tagihan_delete';

    // Metode Pembayaran (Jenis Bayar)
    case METODE_PEMBAYARAN_READ = 'metode_pembayaran_read';
    case METODE_PEMBAYARAN_CREATE = 'metode_pembayaran_create';
    case METODE_PEMBAYARAN_UPDATE = 'metode_pembayaran_update';
    case METODE_PEMBAYARAN_DELETE = 'metode_pembayaran_delete';
    case METODE_PEMBAYARAN_EXPORT = 'metode_pembayaran_export';

    // Referensi Penerimaan
    case REF_PENERIMAAN_READ = 'ref_penerimaan_read';
    case REF_PENERIMAAN_CREATE = 'ref_penerimaan_create';
    case REF_PENERIMAAN_UPDATE = 'ref_penerimaan_update';
    case REF_PENERIMAAN_DELETE = 'ref_penerimaan_delete';

    // Referensi Penjaminan Mutu (PM)
    case REF_PM_READ = 'ref_pm_read';
    case REF_PM_CREATE = 'ref_pm_create';
    case REF_PM_UPDATE = 'ref_pm_update';
    case REF_PM_DELETE = 'ref_pm_delete';

    // Inventaris Keuangan
    case INVENTARIS_READ = 'inventaris_read';

    // Laporan Keuangan
    case LAPORAN_YAYASAN_EXPORT = 'laporan_yayasan_export';
    case LAPORAN_KM_READ = 'laporan_km_read';
    case LAPORAN_KK_READ = 'laporan_kk_read';
    case LAPORAN_RKAS_READ = 'laporan_rkas_read';
    case LAPORAN_KAS_UMUM_READ = 'laporan_kas_umum_read';

    // Hak Akses dan Log
    case HAK_AKSES_MANAGE = 'hak_akses_manage';
    case LOG_AKSES_READ = 'log_akses_read';
    case LOG_AKTIVITAS_READ = 'log_aktivitas_read';

    public function description(): string
    {
        return match ($this) {
            default => ucwords(str_replace('_', ' ', $this->value)),
        };
    }
}
