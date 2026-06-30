<?php

use App\Http\Controllers\Keuangan\CoaController;
use App\Http\Controllers\Keuangan\DashboardKeuanganController;
use App\Http\Controllers\Keuangan\DashboardRktController;
use App\Http\Controllers\Keuangan\EvaluasiRktController;
use App\Http\Controllers\Keuangan\FpdController;
use App\Http\Controllers\Keuangan\HakAksesController;
use App\Http\Controllers\Keuangan\InventarisController;
use App\Http\Controllers\Keuangan\JenisTarifController;
use App\Http\Controllers\Keuangan\KegiatanController;
use App\Http\Controllers\Keuangan\LaporanYayasanController;
use App\Http\Controllers\Keuangan\LogController;
use App\Http\Controllers\Keuangan\MetodePembayaranController;
use App\Http\Controllers\Keuangan\PencatatanPenerimaanController;
use App\Http\Controllers\Keuangan\PenjaminanMutuController;
use App\Http\Controllers\Keuangan\RefJenisTagihanController;
use App\Http\Controllers\Keuangan\RefPenerimaanController;
use App\Http\Controllers\Keuangan\ReportingDashboardController;
use App\Http\Controllers\Keuangan\RkaController;
use App\Http\Controllers\Keuangan\RktController;
use App\Http\Controllers\Keuangan\SumberDanaController;
use App\Http\Controllers\Keuangan\TagihanSiswaController;
use App\Http\Controllers\Keuangan\TahunAkademikController;
use App\Http\Controllers\Keuangan\TahunAnggaranController;
use App\Http\Controllers\Keuangan\TarifController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth:sanctum', 'role.selected'])->group(function () {
    // ==========================================
    // RKT / mst_program_kerja ROUTES
    // ==========================================
    Route::prefix('rkt')
        ->controller(RktController::class)
        ->name('keuangan.rkt.')
        ->group(function () {
            Route::get('/', 'index')->name('index')
                ->middleware('access:rkt_read');

            Route::get('/export/excel', 'exportExcel')
                ->middleware('access:rkt_export');

            Route::get('/eligible-evaluasi', 'eligibleForEvaluasi')
                ->middleware('access:rkt_read');

            Route::get('/{id}', 'show')
                ->middleware('access:rkt_read');

            Route::post('/', 'store')
                ->middleware('access:rkt_create');

            Route::put('/{id}', 'update')
                ->middleware('access:rkt_update');

            Route::post('/{id}/verifikasi', 'verifikasi')
                ->middleware('access:rkt_verify');

            Route::delete('/{id}', 'destroy')
                ->middleware('access:rkt_delete');
        });

    // ==========================================
    // RKA / dtl_program_kerja ROUTES
    // ==========================================
    Route::prefix('rka')
        ->controller(RkaController::class)
        ->group(function () {
            Route::get('/', 'index')
                ->middleware('access:rka_read');

            Route::get('/export/excel', 'exportExcel')
                ->middleware('access:rka_export');

            Route::get('/export/pdf', 'exportPdf')
                ->middleware('access:rka_export');

            Route::get('/program-kerja/{idProgramKerja}', 'byProgramKerja')
                ->middleware('access:rka_read');

            Route::get('/{id}', 'show')
                ->middleware('access:rka_read');

            Route::post('/', 'store')
                ->middleware('access:rka_create');

            Route::put('/{id}', 'update')
                ->middleware('access:rka_update');

            Route::post('/program-kerja/{idProgramKerja}/verifikasi', 'verifikasi')
                ->middleware('access:rka_verify');

            Route::delete('/{id}', 'destroy')
                ->middleware('access:rka_delete');
        });

    // ==========================================
    // COA ROUTES
    // ==========================================
    Route::prefix('coa')
        ->controller(CoaController::class)
        ->group(function () {
            Route::get('/', 'index')
                ->middleware('access:coa_read');

            Route::get('/tree', 'tree')
                ->middleware('access:coa_read');

            Route::get('/export', 'export')
                ->middleware('access:coa_export');

            Route::get('/export/excel', 'exportExcel')
                ->middleware('access:coa_export');

            Route::get('/export/pdf', 'exportPdf')
                ->middleware('access:coa_export');

            Route::get('/{id}', 'show')
                ->middleware('access:coa_read');

            Route::post('/', 'store')
                ->middleware('access:coa_create');

            Route::put('/{id}', 'update')
                ->middleware('access:coa_update');

            Route::delete('/{id}', 'destroy')
                ->middleware('access:coa_delete');
        });

    // ==========================================
    // TAHUN ANGGARAN ROUTES
    // ==========================================
    Route::prefix('tahun-anggaran')
        ->controller(TahunAnggaranController::class)
        ->group(function () {
            Route::get('/', 'index')
                ->middleware('access:tahun_anggaran_read');

            Route::get('/{id}', 'show')
                ->middleware('access:tahun_anggaran_read');

            Route::post('/', 'store')
                ->middleware('access:tahun_anggaran_create');

            Route::put('/{id}', 'update')
                ->middleware('access:tahun_anggaran_update');

            Route::delete('/{id}', 'destroy')
                ->middleware('access:tahun_anggaran_delete');
        });

    // ==========================================
    // SUMBER DANA ROUTES
    // ==========================================
    Route::prefix('sumber-dana')
        ->controller(SumberDanaController::class)
        ->group(function () {
            Route::get('/', 'index')
                ->middleware('access:sumber_dana_read');

            Route::get('/tree', 'tree')
                ->middleware('access:sumber_dana_read');

            Route::get('/{id}', 'show')
                ->middleware('access:sumber_dana_read');

            Route::post('/', 'store')
                ->middleware('access:sumber_dana_create');

            Route::put('/{id}', 'update')
                ->middleware('access:sumber_dana_update');

            Route::delete('/{id}', 'destroy')
                ->middleware('access:sumber_dana_delete');
        });

    // ==========================================
    // Yayasan ROUTES
    // ==========================================
    Route::prefix('yayasan')
        ->controller(LaporanYayasanController::class)
        ->group(function () {
            Route::get('/', 'index')
                ->middleware('access:laporan_yayasan_export');

            Route::get('/export/excel', 'exportExcel')
                ->middleware('access:laporan_yayasan_export');
        });

    // ==========================================
    // REPORTING DASHBOARD ROUTES
    // ==========================================
    Route::prefix('reporting-dashboard')
        ->controller(ReportingDashboardController::class)
        ->group(function () {
            Route::prefix('laporan-penerimaan-km')
                ->middleware('access:laporan_km_read')
                ->group(function () {
                    Route::get('/', 'laporanPenerimaanKm');
                    Route::get('/export/excel', 'laporanPenerimaanKmExportExcel');
                    Route::get('/export/pdf', 'laporanPenerimaanKmExportPdf');
                });

            Route::prefix('laporan-pengeluaran-kk')
                ->middleware('access:laporan_kk_read')
                ->group(function () {
                    Route::get('/', 'laporanPengeluaranKk');
                    Route::get('/export/excel', 'laporanPengeluaranKkExportExcel');
                    Route::get('/export/pdf', 'laporanPengeluaranKkExportPdf');
                });

            Route::prefix('laporan-rkas')
                ->middleware('access:laporan_rkas_read')
                ->group(function () {
                    Route::get('/', 'laporanRkas');
                    Route::get('/export/excel', 'laporanRkasExportExcel');
                    Route::get('/export/pdf', 'laporanRkasExportPdf');
                });

            Route::prefix('laporan-kas-umum')
                ->middleware('access:laporan_kas_umum_read')
                ->group(function () {
                    Route::get('/', 'laporanKasUmum');
                    Route::get('/export/excel', 'laporanKasUmumExportExcel');
                    Route::get('/export/pdf', 'laporanKasUmumExportPdf');
                });
        });

    // ==========================================
    // DASHBOARD RKT
    // ==========================================
    Route::prefix('dashboard-rkt')
        ->controller(DashboardRktController::class)
        ->group(function () {
            Route::get('/summary', 'summary')
                ->middleware('access:dashboard_rkt_read');
        });

    // ==========================================
    // DASHBOARD KEUANGAN
    // ==========================================
    Route::prefix('dashboard-keuangan')
        ->controller(DashboardKeuanganController::class)
        ->group(function () {
            Route::get('/summary', 'summary')
                ->middleware('access:dashboard_keuangan_read');
            Route::get('/charts', 'charts')
                ->middleware('access:dashboard_keuangan_read');
        });

    // ==========================================
    // METODE PEMBAYARAN ROUTES
    // ==========================================
    Route::prefix('metode-pembayaran')
        ->controller(MetodePembayaranController::class)
        ->group(function () {
            Route::get('/', 'index')
                ->middleware('access:metode_pembayaran_read');

            Route::get('/{id}', 'show')
                ->middleware('access:metode_pembayaran_read');

            Route::post('/', 'store')
                ->middleware('access:metode_pembayaran_create');

            Route::put('/{id}', 'update')
                ->middleware('access:metode_pembayaran_update');

            Route::delete('/{id}', 'destroy')
                ->middleware('access:metode_pembayaran_delete');

            Route::get('/export/excel', 'exportExcel')
                ->middleware('access:metode_pembayaran_export');

            Route::get('/export/pdf', 'exportPdf')
                ->middleware('access:metode_pembayaran_export');
        });

    // ==========================================
    // JENIS TAGIHAN ROUTES
    // ==========================================
    Route::prefix('jenis-tagihan')
        ->controller(RefJenisTagihanController::class)
        ->group(function () {
            Route::get('/', 'index')
                ->middleware('access:jenis_tagihan_read');

            Route::get('/{id}', 'show')
                ->middleware('access:jenis_tagihan_read');

            Route::post('/', 'store')
                ->middleware('access:jenis_tagihan_create');

            Route::put('/{id}', 'update')
                ->middleware('access:jenis_tagihan_update');

            Route::delete('/{id}', 'destroy')
                ->middleware('access:jenis_tagihan_delete');
        });

    // ==========================================
    // REF PENERIMAAN ROUTES
    // ==========================================
    Route::prefix('ref-penerimaan')
        ->controller(RefPenerimaanController::class)
        ->group(function () {
            Route::get('/', 'index')
                ->middleware('access:ref_penerimaan_read');

            Route::get('/tree', 'tree')
                ->middleware('access:ref_penerimaan_read');

            Route::get('/{id}', 'show')
                ->middleware('access:ref_penerimaan_read');

            Route::post('/', 'store')
                ->middleware('access:ref_penerimaan_create');

            Route::put('/{id}', 'update')
                ->middleware('access:ref_penerimaan_update');

            Route::delete('/{id}', 'destroy')
                ->middleware('access:ref_penerimaan_delete');
        });

    // ==========================================
    // TAGIHAN SISWA ROUTES
    // ==========================================
    Route::prefix('tagihan-siswa')
        ->controller(TagihanSiswaController::class)
        ->group(function () {
            Route::get('/', 'index')
                ->middleware('access:tagihan_siswa_read');

            Route::get('/riwayat-pembayaran', 'riwayatPembayaran')
                ->middleware('access:tagihan_siswa_riwayat');

            Route::get('/riwayat-pembayaran/nis/{nisSiswa}', 'riwayatPembayaranByNis')
                ->middleware('access:tagihan_siswa_riwayat');

            // --------------------------------------
            // PENGELOLAAN TAGIHAN SISWA ROUTES
            // --------------------------------------

            Route::get('/siswa-aktif', 'getSiswaAktif')
                ->middleware('access:tagihan_siswa_read');

            // Export pengolaan tagihan siswa
            Route::get('/export', 'exportExcel')
                ->middleware('access:tagihan_siswa_export');

            Route::get('/{id}', 'show')
                ->middleware('access:tagihan_siswa_read');

            Route::post('/{id}/bayar', 'bayar')
                ->middleware('access:tagihan_siswa_bayar');

            // Menambah pengolaan tagihan siswa
            Route::post('/', 'store')
                ->middleware('access:tagihan_siswa_create');

            // Mengubah pengolaan tagihan siswa
            Route::put('/{id}', 'update')
                ->middleware('access:tagihan_siswa_update');

            // Menghapus pengolaan tagihan siswa
            Route::delete('/{id}', 'destroy')
                ->middleware('access:tagihan_siswa_delete');

            // Memverifikasi Pembayaran Siswa
            Route::post('/pembayaran/{id}/verifikasi', 'verifikasiPembayaran')
                ->middleware('access:tagihan_siswa_verify');
        });

    // ==========================================
    // PENERIMAAN ROUTES
    // ==========================================
    Route::prefix('pencatatan-penerimaan')
        ->controller(PencatatanPenerimaanController::class)
        ->group(function () {
            Route::get('/', 'index')
                ->middleware('access:penerimaan_read');

            Route::get('/export', 'export')
                ->middleware('access:penerimaan_export');

            Route::get('/export/excel', 'exportExcel')
                ->middleware('access:penerimaan_export');

            Route::get('/export/pdf', 'exportPdf')
                ->middleware('access:penerimaan_export');

            Route::get('/{id}', 'show')
                ->middleware('access:penerimaan_read');

            Route::post('/', 'store')
                ->middleware('access:penerimaan_create');

            Route::put('/{id}', 'update')
                ->middleware('access:penerimaan_update');

            Route::delete('/{id}', 'destroy')
                ->middleware('access:penerimaan_delete');
        });

    // ==========================================
    // HAK AKSES (ROLE & PERMISSION) ROUTES
    // ==========================================
    Route::prefix('hak-akses')
        ->controller(HakAksesController::class)
        ->group(function () {
            Route::get('/jabatan', 'indexJabatan')
                ->middleware('access:hak_akses_manage');

            Route::get('/jabatan/{id}', 'showJabatan')
                ->middleware('access:hak_akses_manage');

            Route::put('/jabatan/{id}/menus', 'updateJabatanMenus')
                ->middleware('access:hak_akses_manage');

            Route::get('/karyawan', 'indexKaryawan')
                ->middleware('access:hak_akses_manage');

            Route::get('/karyawan/{nip}', 'showKaryawan')
                ->middleware('access:hak_akses_manage');

            Route::post('/karyawan/{nip}/jabatan', 'assignJabatan')
                ->middleware('access:hak_akses_manage');

            Route::put('/karyawan-jabatan/{id}', 'updateJabatanAssignment')
                ->middleware('access:hak_akses_manage');

            Route::delete('/karyawan-jabatan/{id}', 'removeJabatanAssignment')
                ->middleware('access:hak_akses_manage');

            Route::get('/menus', 'indexMenus')
                ->middleware('access:hak_akses_manage');

            Route::get('/sistem-informasi', 'indexSistemInformasi')
                ->middleware('access:hak_akses_manage');
        });

    // ==========================================
    // KEGIATAN ROUTES
    // ==========================================
    Route::prefix('kegiatan')
        ->controller(KegiatanController::class)
        ->group(function () {
            Route::get('/search', 'search')
                ->middleware('access:kegiatan_search');

            Route::get('/', 'index')
                ->middleware('access:kegiatan_read');

            Route::get('/export/excel', 'exportExcel')
                ->middleware('access:kegiatan_export');

            Route::get('/export/pdf', 'exportPdf')
                ->middleware('access:kegiatan_export');

            Route::get('/{id}', 'show')
                ->middleware('access:kegiatan_read');

            Route::post('/', 'store')
                ->middleware('access:kegiatan_create');

            Route::put('/{id}', 'update')
                ->middleware('access:kegiatan_update');

            Route::delete('/{id}', 'destroy')
                ->middleware('access:kegiatan_delete');
        });

    // ==========================================
    // JENIS TARIF ROUTES
    // ==========================================
    Route::prefix('jenis-tarif')
        ->controller(JenisTarifController::class)
        ->group(function () {
            Route::get('/', 'index')
                ->middleware('access:jenis_tarif_read');

            Route::get('/{id}', 'show')
                ->middleware('access:jenis_tarif_read');

            Route::post('/', 'store')
                ->middleware('access:jenis_tarif_create');

            Route::put('/{id}', 'update')
                ->middleware('access:jenis_tarif_update');

            Route::delete('/{id}', 'destroy')
                ->middleware('access:jenis_tarif_delete');

            Route::get('/export/excel', 'exportExcel')
                ->middleware('access:jenis_tarif_export');

            Route::get('/export/pdf', 'exportPdf')
                ->middleware('access:jenis_tarif_export');
        });

    // ==========================================
    // REFERENSI PENJAMINAN MUTU ROUTES
    // ==========================================
    Route::prefix('ref-pm')
        ->controller(PenjaminanMutuController::class)
        ->group(function () {
            Route::get('/', 'index')
                ->middleware('access:ref_pm_read');

            Route::get('/tree', 'tree')
                ->middleware('access:ref_pm_read');

            Route::get('/program-kerja/{idProgramKerja}/available', 'availableForEvaluasi')
                ->middleware('access:rkt_read');

            Route::get('/{id}', 'show')
                ->middleware('access:ref_pm_read');

            Route::post('/', 'store')
                ->middleware('access:ref_pm_create');

            Route::put('/{id}', 'update')
                ->middleware('access:ref_pm_update');

            Route::delete('/{id}', 'destroy')
                ->middleware('access:ref_pm_delete');
        });

    // ==========================================
    // TAHUN AKADEMIK ROUTES
    // ==========================================
    Route::prefix('tahun-akademik')
        ->controller(TahunAkademikController::class)
        ->group(function () {
            Route::get('/', 'index')
                ->middleware('access:tahun_akademik_read');

            Route::get('/{id}', 'show')
                ->middleware('access:tahun_akademik_read');

            Route::post('/', 'store')
                ->middleware('access:tahun_akademik_create');

            Route::put('/{id}', 'update')
                ->middleware('access:tahun_akademik_update');

            Route::delete('/{id}', 'destroy')
                ->middleware('access:tahun_akademik_delete');
        });

    // ==========================================
    // INVENTARIS ROUTES
    // ==========================================
    Route::prefix('inventaris')
        ->controller(InventarisController::class)
        ->group(function () {
            Route::get('/perencanaan', 'daftarPerencanaanInventaris')
                ->middleware('access:inventaris_read');
        });

    // ==========================================
    // MENGELOLA FPD
    // ==========================================

    Route::prefix('fpd')
        ->controller(FpdController::class)
        ->group(function () {
            Route::get('/', 'index')
                ->middleware('access:fpd_search');

            Route::get('/export/excel', 'exportExcel')
                ->middleware('access:fpd_export');

            Route::get('/{id}', 'show')
                ->middleware('access:fpd_read');

            Route::post('/', 'store')
                ->middleware('access:fpd_create');

            Route::put('/{id}', 'update')
                ->middleware('access:fpd_update');

            Route::delete('/{id}', 'destroy')
                ->middleware('access:fpd_delete');

            Route::post('/{id}/verifikasi', 'verifikasi')
                ->middleware('access:fpd_verify');
        });

    // ==========================================
    // EVALUASI RKT
    // ==========================================
    Route::prefix('evaluasi-rkt')
        ->controller(EvaluasiRktController::class)
        ->group(function () {
            Route::get('/export/excel', 'export')
                ->middleware('access:evaluasi_rkt_export');

            Route::get('/', 'index')
                ->middleware('access:evaluasi_rkt_read');

            Route::get('/program-kerja/{idProgramKerja}/rekap', 'byProgramKerjaGrouped')
                ->middleware('access:evaluasi_rkt_read');

            Route::get('/program-kerja/{idProgramKerja}', 'byProgramKerja')
                ->middleware('access:evaluasi_rkt_read');

            Route::get('/{id}', 'show')
                ->middleware('access:evaluasi_rkt_read');

            Route::post('/', 'store')
                ->middleware('access:evaluasi_rkt_create');

            Route::put('/{id}', 'update')
                ->middleware('access:evaluasi_rkt_update');

            Route::delete('/{id}', 'destroy')
                ->middleware('access:evaluasi_rkt_delete');

            Route::post('/{id}/verifikasi', 'verifikasi')
                ->middleware('access:evaluasi_rkt_verify');
        });

    // ==========================================
    // TARIF ROUTES
    // ==========================================

    Route::prefix('tarif')
        ->controller(TarifController::class)
        ->group(function () {
            Route::get('/', 'index')
                ->middleware('access:tarif_read');

            Route::get('/export/excel', 'exportExcel')
                ->middleware('access:tarif_export');

            Route::get('/export/pdf', 'exportPdf')
                ->middleware('access:tarif_export');

            Route::get('/{id}', 'show')
                ->middleware('access:tarif_read');

            Route::post('/', 'store')
                ->middleware('access:tarif_create');

            Route::put('/{id}', 'update')
                ->middleware('access:tarif_update');

            Route::delete('/{id}', 'destroy')
                ->middleware('access:tarif_delete');
        });

    // ==========================================
    // LOG ROUTES
    // ==========================================
    Route::prefix('log')
        ->controller(LogController::class)
        ->group(function () {
            Route::get('/akses', 'getAccessLogs')
                ->middleware('access:log_akses_read');
            Route::get('/aktivitas', 'getActivityLogs')
                ->middleware('access:log_aktivitas_read');
        });
});

// Rute khusus untuk Siswa (menggunakan prefix siswa dan auth tanpa role.selected)
Route::middleware(['auth:sanctum'])->prefix('siswa')->group(function () {
    // Tagihan dan Metode Pembayaran
    Route::get('/tagihan-siswa', [\App\Http\Controllers\Keuangan\TagihanSiswaController::class, 'index']);
    Route::get('/tagihan-siswa/riwayat-pembayaran', [\App\Http\Controllers\Keuangan\TagihanSiswaController::class, 'riwayatPembayaran']);
    Route::get('/tagihan-siswa/{id}', [\App\Http\Controllers\Keuangan\TagihanSiswaController::class, 'show']);
    Route::post('/tagihan-siswa/{id}/bayar', [\App\Http\Controllers\Keuangan\TagihanSiswaController::class, 'bayar']);
    Route::get('/metode-pembayaran', [\App\Http\Controllers\Keuangan\MetodePembayaranController::class, 'index']);
});
