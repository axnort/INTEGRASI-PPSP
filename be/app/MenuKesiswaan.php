<?php

namespace App;

enum MenuKesiswaan: string
{
    // Dashboard Guru BK
    case DASHBOARD_GURU_BK_READ = 'dashboard_guru_bk_read';

    // Kategori Prestasi
    case KATEGORI_PRESTASI_READ = 'kategori_prestasi_read';
    case KATEGORI_PRESTASI_CREATE = 'kategori_prestasi_create';
    case KATEGORI_PRESTASI_UPDATE = 'kategori_prestasi_update';
    case KATEGORI_PRESTASI_DELETE = 'kategori_prestasi_delete';

    // Referensi Prestasi
    case REFERENSI_PRESTASI_READ = 'referensi_prestasi_read';
    case REFERENSI_PRESTASI_CREATE = 'referensi_prestasi_create';
    case REFERENSI_PRESTASI_UPDATE = 'referensi_prestasi_update';
    case REFERENSI_PRESTASI_DELETE = 'referensi_prestasi_delete';

    // Kategori Pelanggaran
    case KATEGORI_PELANGGARAN_READ = 'kategori_pelanggaran_read';
    case KATEGORI_PELANGGARAN_CREATE = 'kategori_pelanggaran_create';
    case KATEGORI_PELANGGARAN_UPDATE = 'kategori_pelanggaran_update';
    case KATEGORI_PELANGGARAN_DELETE = 'kategori_pelanggaran_delete';

    // Referensi Pelanggaran
    case REFERENSI_PELANGGARAN_READ = 'referensi_pelanggaran_read';
    case REFERENSI_PELANGGARAN_CREATE = 'referensi_pelanggaran_create';
    case REFERENSI_PELANGGARAN_UPDATE = 'referensi_pelanggaran_update';
    case REFERENSI_PELANGGARAN_DELETE = 'referensi_pelanggaran_delete';

    // Prestasi Siswa
    case PRESTASI_SISWA_READ = 'prestasi_siswa_read';
    case PRESTASI_SISWA_CREATE = 'prestasi_siswa_create';
    case PRESTASI_SISWA_DELETE = 'prestasi_siswa_delete';

    // Pelanggaran Siswa
    case PELANGGARAN_SISWA_READ = 'pelanggaran_siswa_read';
    case PELANGGARAN_SISWA_CREATE = 'pelanggaran_siswa_create';
    case PELANGGARAN_SISWA_DELETE = 'pelanggaran_siswa_delete';

    // Rekomendasi Pulang
    case REKOMENDASI_PULANG_READ = 'rekomendasi_pulang_read';
    case NOTIFIKASI_REKOMENDASI_PULANG_READ = 'notifikasi_rekomendasi_pulang_read';

    // Rekap Poin Siswa
    case REKAP_POIN_SISWA_READ = 'rekap_poin_siswa_read';
    case REKAP_POIN_SISWA_EXPORT = 'rekap_poin_siswa_export';

    // Surat Peringatan Siswa
    case SURAT_PERINGATAN_SISWA_READ = 'surat_peringatan_siswa_read';
    case SURAT_PERINGATAN_SISWA_CREATE = 'surat_peringatan_siswa_create';
    case SURAT_PERINGATAN_SISWA_UPDATE = 'surat_peringatan_siswa_update';
    case SURAT_PERINGATAN_SISWA_DELETE = 'surat_peringatan_siswa_delete';
    case SURAT_PERINGATAN_SISWA_EXPORT = 'surat_peringatan_siswa_export';

    // Tim PPDB
    case DASHBOARD_PPDB_READ = 'dashboard_ppdb_read';
    case NOTIFIKASI_PEMBAYARAN_READ = 'notifikasi_pembayaran_read';

    // Penerimaan Calon Siswa
    case PENERIMAAN_CALON_SISWA_READ = 'penerimaan_calon_siswa_read';
    case PENERIMAAN_CALON_SISWA_CREATE = 'penerimaan_calon_siswa_create';
    case PENERIMAAN_CALON_SISWA_UPDATE = 'penerimaan_calon_siswa_update';
    case PENERIMAAN_CALON_SISWA_EXPORT = 'penerimaan_calon_siswa_export';

    // Verifikasi
    case VERIFIKASI_PEMBAYARAN_READ = 'verifikasi_pembayaran_read';
    case VERIFIKASI_PEMBAYARAN_UPDATE = 'verifikasi_pembayaran_update';

    // Verifikasi Dokumen
    case VERIFIKASI_DOKUMEN_READ = 'verifikasi_dokumen_read';
    case VERIFIKASI_DOKUMEN_UPDATE = 'verifikasi_dokumen_update';

    // Data Calon Siswa
    case DATA_CALON_SISWA_READ = 'data_calon_siswa_read';
    case DATA_CALON_SISWA_CREATE = 'data_calon_siswa_create';
    case DATA_CALON_SISWA_UPDATE = 'data_calon_siswa_update';
    case DATA_CALON_SISWA_DELETE = 'data_calon_siswa_delete';

    // Jalur Pendaftaran
    case JALUR_PENDAFTARAN_READ = 'jalur_pendaftaran_read';
    case JALUR_PENDAFTARAN_CREATE = 'jalur_pendaftaran_create';
    case JALUR_PENDAFTARAN_UPDATE = 'jalur_pendaftaran_update';
    case JALUR_PENDAFTARAN_DELETE = 'jalur_pendaftaran_delete';

    // Jadwal Wawancara
    case JADWAL_WAWANCARA_READ = 'jadwal_wawancara_read';
    case JADWAL_WAWANCARA_CREATE = 'jadwal_wawancara_create';
    case JADWAL_WAWANCARA_UPDATE = 'jadwal_wawancara_update';
    case JADWAL_WAWANCARA_DELETE = 'jadwal_wawancara_delete';

    // Tim Pewawancara
    case DASHBOARD_WAWANCARA_READ = 'dashboard_wawancara_read';
    case DATA_CALON_WAWANCARA_READ = 'data_calon_wawancara_read';
    case DATA_CALON_WAWANCARA_CREATE = 'data_calon_wawancara_create';
    case DATA_CALON_WAWANCARA_UPDATE = 'data_calon_wawancara_update';
    case DATA_CALON_WAWANCARA_DELETE = 'data_calon_wawancara_delete';

    // Tim Tracer
    case DASHBOARD_TRACER_READ = 'dashboard_tracer_read';
    case DATA_ALUMNI_READ = 'data_alumni_read';
    case DATA_ALUMNI_EXPORT = 'data_alumni_export';

    public function description(): string
    {
        return match ($this) {
            default => ucwords(str_replace('_', ' ', $this->value)),
        };
    }
}
