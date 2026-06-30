<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private array $menuMapping = [
        'Dashboard Keuangan' => 'dashboard_keuangan_read',
        'Dashboard RKT' => 'dashboard_rkt_read',
        'Menampilkan Thn Anggaran' => 'tahun_anggaran_read',
        'Menambah Thn Anggaran' => 'tahun_anggaran_create',
        'Mengubah Thn Anggaran' => 'tahun_anggaran_update',
        'Menghapus Thn Anggaran' => 'tahun_anggaran_delete',
        'Menampilkan Thn Akademik' => 'tahun_akademik_read',
        'Menambah Thn Akademik' => 'tahun_akademik_create',
        'Mengubah Thn Akademik' => 'tahun_akademik_update',
        'Menghapus Thn Akademik' => 'tahun_akademik_delete',
        'Menampilkan COA' => 'coa_read',
        'Menambah COA' => 'coa_create',
        'Mengubah COA' => 'coa_update',
        'Menghapus COA' => 'coa_delete',
        'Mengekspor COA' => 'coa_export',
        'Menampilkan Jenis Tarif' => 'jenis_tarif_read',
        'Menambah Jenis Tarif' => 'jenis_tarif_create',
        'Mengubah Jenis Tarif' => 'jenis_tarif_update',
        'Menghapus Jenis Tarif' => 'jenis_tarif_delete',
        'Mengekspor Jenis Tarif' => 'jenis_tarif_export',
        'Menampilkan Tarif' => 'tarif_read',
        'Menambah Tarif' => 'tarif_create',
        'Mengubah Tarif' => 'tarif_update',
        'Menghapus Tarif' => 'tarif_delete',
        'Mengekspor Tarif' => 'tarif_export',
        'Menampilkan RKA' => 'rka_read',
        'Menambah RKA' => 'rka_create',
        'Mengubah RKA' => 'rka_update',
        'Menghapus RKA' => 'rka_delete',
        'Mengekspor RKA' => 'rka_export',
        'Memverifikasi RKA' => 'rka_verify',
        'Menampilkan Kegiatan' => 'kegiatan_read',
        'Mencari Kegiatan' => 'kegiatan_search',
        'Menambah Kegiatan' => 'kegiatan_create',
        'Mengubah Kegiatan' => 'kegiatan_update',
        'Menghapus Kegiatan' => 'kegiatan_delete',
        'Mengekspor Kegiatan' => 'kegiatan_export',
        'Menampilkan RKT' => 'rkt_read',
        'Mencari RKT' => 'rkt_search',
        'Menambah RKT' => 'rkt_create',
        'Mengubah RKT' => 'rkt_update',
        'Menghapus RKT' => 'rkt_delete',
        'Mengekspor RKT' => 'rkt_export',
        'Menverifikasi RKT' => 'rkt_verify',
        'Menampilkan Evaluasi RKT' => 'evaluasi_rkt_read',
        'Menambah Evaluasi RKT' => 'evaluasi_rkt_create',
        'Mengubah Evaluasi RKT' => 'evaluasi_rkt_update',
        'Menghapus Evaluasi RKT' => 'evaluasi_rkt_delete',
        'Mengekspor Evaluasi RKT' => 'evaluasi_rkt_export',
        'Memverifikasi Eval RKT' => 'evaluasi_rkt_verify',
        'Menampilkan Sumber Dana' => 'sumber_dana_read',
        'Menambah Sumber Dana' => 'sumber_dana_create',
        'Mengubah Sumber Dana' => 'sumber_dana_update',
        'Menghapus Sumber Dana' => 'sumber_dana_delete',
        'Menampilkan FPD' => 'fpd_read',
        'Mencari FPD' => 'fpd_search',
        'Menambah FPD' => 'fpd_create',
        'Mengubah FPD' => 'fpd_update',
        'Menghapus FPD' => 'fpd_delete',
        'Mengekspor FPD' => 'fpd_export',
        'Memverifikasi FPD' => 'fpd_verify',
        'Menampilkan Penerimaan' => 'penerimaan_read',
        'Menambah Penerimaan' => 'penerimaan_create',
        'Mengubah Penerimaan' => 'penerimaan_update',
        'Menghapus Penerimaan' => 'penerimaan_delete',
        'Mengekspor Penerimaan' => 'penerimaan_export',
        'Menampilkan Tagihan Siswa' => 'tagihan_siswa_read',
        'Menambah Tagihan Siswa' => 'tagihan_siswa_create',
        'Mengubah Tagihan Siswa' => 'tagihan_siswa_update',
        'Menghapus Tagihan Siswa' => 'tagihan_siswa_delete',
        'Mengekspor Tagihan Siswa' => 'tagihan_siswa_export',
        'Membayar Tagihan Siswa' => 'tagihan_siswa_bayar',
        'Menampilkan HstryBTagihan' => 'tagihan_siswa_riwayat',
        'Memverifikasi Pemb Siswa' => 'tagihan_siswa_verify',
        'Menampilkan Jenis Tagihan' => 'jenis_tagihan_read',
        'Menambah Jenis Tagihan' => 'jenis_tagihan_create',
        'Mengubah Jenis Tagihan' => 'jenis_tagihan_update',
        'Menghapus Jenis Tagihan' => 'jenis_tagihan_delete',
        'Menampilkan Jenis Bayar' => 'metode_pembayaran_read',
        'Menambah Jenis Bayar' => 'metode_pembayaran_create',
        'Mengubah Jenis Bayar' => 'metode_pembayaran_update',
        'Menghapus Jenis Bayar' => 'metode_pembayaran_delete',
        'Mengekspor Jenis Bayar' => 'metode_pembayaran_export',
        'Menampilkan RefPenerimaan' => 'ref_penerimaan_read',
        'Menambah RefPenerimaan' => 'ref_penerimaan_create',
        'Mengubah RefPenerimaan' => 'ref_penerimaan_update',
        'Menghapus RefPenerimaan' => 'ref_penerimaan_delete',
        'Menampilkan Ref PM' => 'ref_pm_read',
        'Menambah Ref PM' => 'ref_pm_create',
        'Mengubah Ref PM' => 'ref_pm_update',
        'Menghapus Ref PM' => 'ref_pm_delete',
        'Menampilkan Inventaris' => 'inventaris_read',
        'Mengekspor Lap Yayasan' => 'laporan_yayasan_export',
        'Lap Penerimaan KM' => 'laporan_km_read',
        'Lap Pengeluaran KK' => 'laporan_kk_read',
        'Lap RKAS' => 'laporan_rkas_read',
        'Lap Kas Umum' => 'laporan_kas_umum_read',
        'Mengelola Hak Akses' => 'hak_akses_manage',
        'Melihat Log Akses' => 'log_akses_read',
        'Melihat Log Aktivitas' => 'log_aktivitas_read',
    ];

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        foreach ($this->menuMapping as $oldName => $newName) {
            DB::table('mst_si_menu')
                ->where('NAMA_MENU', $oldName)
                ->update(['NAMA_MENU' => $newName]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        foreach ($this->menuMapping as $oldName => $newName) {
            DB::table('mst_si_menu')
                ->where('NAMA_MENU', $newName)
                ->update(['NAMA_MENU' => $oldName]);
        }
    }
};
