<?php

use App\Http\Controllers\KaryawanController;
use App\Http\Controllers\perpustakaan\CpKoleksiController;
use App\Http\Controllers\perpustakaan\DashboardPerpustakaanController;
use App\Http\Controllers\perpustakaan\MstKoleksiBukuController;
use App\Http\Controllers\perpustakaan\MstKoleksiLaporanController;
use App\Http\Controllers\perpustakaan\PemustakaBookingController;
use App\Http\Controllers\perpustakaan\RefKoleksiController;
use App\Http\Controllers\perpustakaan\TrBookingController;
use App\Http\Controllers\perpustakaan\TrPeminjamanController;
use App\Http\Controllers\perpustakaan\TrKunjunganPerpusController;
use App\Http\Controllers\perpustakaan\TrPemusnahanBukuController;
use Illuminate\Support\Facades\Route;

// route untuk siswa
Route::middleware(['auth:sanctum', 'check.kesiswaan:siswa'])
    ->prefix('siswa/perpustakaan')
    ->group(function () {
        Route::get('/katalog', [PemustakaBookingController::class, 'catalog']);
        Route::get('/booking-saya', [PemustakaBookingController::class, 'myBookings']);
        Route::post('/booking', [PemustakaBookingController::class, 'store']);
        Route::patch('/booking/{booking}/cancel', [PemustakaBookingController::class, 'cancel']);
    });

Route::middleware(['auth:sanctum', 'role.selected', 'access:dashboard_perpustakaan_read'])
    ->group(function () {
        Route::get('/dashboard-perpustakaan', [DashboardPerpustakaanController::class, 'index']);
        Route::get('/dashboard-perpustakaan/laporan/{jenis}', [DashboardPerpustakaanController::class, 'laporan']);
    });

Route::middleware(['auth:sanctum', 'role.selected', 'access:presensi_pemustaka_manage'])
    ->group(function () {
        Route::get('/kunjungan', [TrKunjunganPerpusController::class, 'index']);
        Route::post('/kunjungan/masuk', [TrKunjunganPerpusController::class, 'presensiMasuk']);
        Route::post('/kunjungan/keluar', [TrKunjunganPerpusController::class, 'presensiKeluar']);

        Route::get('/kelas', [TrKunjunganPerpusController::class, 'kelas']);
        Route::get('/siswa/{nisn}', [TrKunjunganPerpusController::class, 'siswaByNisn'])
            ->whereNumber('nisn');

        Route::get(
            '/laporan/distribusi-kunjungan-hari',
            [TrKunjunganPerpusController::class, 'laporanDistribusiHari']
        );
        Route::get(
            '/laporan/distribusi-kunjungan-kelas',
            [TrKunjunganPerpusController::class, 'laporanDistribusiKelas']
        );
        Route::get(
            '/laporan/jumlah-kunjungan-bulanan-rekap',
            [TrKunjunganPerpusController::class, 'laporanRekapBulanan']
        );
    });

Route::middleware(['auth:sanctum', 'role.selected', 'access:booking_buku_manage'])
    ->group(function () {
        Route::get('/booking', [TrBookingController::class, 'index']);
        Route::post('/booking', [TrBookingController::class, 'store']);
        Route::get('/booking/{id}', [TrBookingController::class, 'show'])
            ->whereNumber('id');
        Route::post('/booking/{id}/confirm', [TrBookingController::class, 'confirm'])
            ->whereNumber('id');
        Route::delete('/booking/{id}', [TrBookingController::class, 'cancel'])
            ->whereNumber('id');
    });

Route::middleware(['auth:sanctum', 'role.selected', 'access:kategori_buku_manage'])
    ->group(function () {
        Route::get('/ref-koleksi', [RefKoleksiController::class, 'index']);
        Route::post('/ref-koleksi', [RefKoleksiController::class, 'store']);
        Route::get('/ref-koleksi/{id}', [RefKoleksiController::class, 'show'])
            ->whereNumber('id');
        Route::put('/ref-koleksi/{id}', [RefKoleksiController::class, 'update'])
            ->whereNumber('id');
        Route::delete('/ref-koleksi/{id}', [RefKoleksiController::class, 'destroy'])
            ->whereNumber('id');
    });

Route::middleware(['auth:sanctum', 'role.selected', 'access:buku_manage'])
    ->group(function () {
        Route::get('/koleksi-buku', [MstKoleksiBukuController::class, 'index']);
        Route::get('/koleksi-buku/export', [MstKoleksiBukuController::class, 'exportExcel']);
        Route::get('/koleksi-buku/export-pdf', [MstKoleksiBukuController::class, 'exportPdf']);
        Route::get('/koleksi-buku/barcode-data', [MstKoleksiBukuController::class, 'barcodeData']);
        Route::get('/koleksi-buku/barcode-pdf', [MstKoleksiBukuController::class, 'barcodePdf']);
        Route::post('/koleksi-buku/barcode-pdf', [MstKoleksiBukuController::class, 'barcodePdf']);
        Route::get('/koleksi-buku/import-template', [MstKoleksiBukuController::class, 'downloadImportTemplate']);
        Route::post('/koleksi-buku/import', [MstKoleksiBukuController::class, 'importExcel']);
        Route::get('/laporan/inventarisasi-buku-pdf', [MstKoleksiBukuController::class, 'laporanInventarisasiBukuPdf']);
        Route::post('/koleksi-buku', [MstKoleksiBukuController::class, 'store']);
        Route::get('/koleksi-buku/{isbn}/copy', [CpKoleksiController::class, 'index'])
            ->where('isbn', '[^/]+');
        Route::post('/koleksi-buku/{isbn}/copy', [CpKoleksiController::class, 'store'])
            ->where('isbn', '[^/]+');
        Route::get('/koleksi-buku/{isbn}', [MstKoleksiBukuController::class, 'show'])
            ->where('isbn', '[^/]+');
        Route::put('/koleksi-buku/{isbn}', [MstKoleksiBukuController::class, 'update'])
            ->where('isbn', '[^/]+');
        Route::post('/koleksi-buku/{isbn}', [MstKoleksiBukuController::class, 'update'])
            ->where('isbn', '[^/]+');
        Route::delete('/koleksi-buku/{isbn}', [MstKoleksiBukuController::class, 'destroy'])
            ->where('isbn', '[^/]+');
        Route::put('/koleksi-copy/{id}', [CpKoleksiController::class, 'update'])
            ->whereNumber('id');
        Route::delete('/koleksi-copy/{id}', [CpKoleksiController::class, 'destroy'])
            ->whereNumber('id');

        Route::get('/koleksi-laporan/pkl-siswa-options', [MstKoleksiLaporanController::class, 'pklSiswaOptions']);
        Route::get('/koleksi-laporan', [MstKoleksiLaporanController::class, 'index']);
        Route::post('/koleksi-laporan', [MstKoleksiLaporanController::class, 'store']);
        Route::get('/koleksi-laporan/{id}/copy', [CpKoleksiController::class, 'indexByLaporan'])
            ->whereNumber('id');
        Route::post('/koleksi-laporan/{id}/copy', [CpKoleksiController::class, 'storeByLaporan'])
            ->whereNumber('id');
        Route::get('/koleksi-laporan/{id}', [MstKoleksiLaporanController::class, 'show'])
            ->whereNumber('id');
        Route::put('/koleksi-laporan/{id}', [MstKoleksiLaporanController::class, 'update'])
            ->whereNumber('id');
        Route::delete('/koleksi-laporan/{id}', [MstKoleksiLaporanController::class, 'destroy'])
            ->whereNumber('id');
    });

Route::middleware(['auth:sanctum', 'role.selected', 'access:peminjaman_manage'])
    ->group(function () {
        Route::get('/peminjaman/anggota/siswa/{nisn}', [TrKunjunganPerpusController::class, 'siswaByNisn'])
            ->whereNumber('nisn');
        Route::get('/peminjaman/anggota/karyawan/{nip_karyawan}', [KaryawanController::class, 'show']);
        Route::get('/peminjaman/koleksi/search', [CpKoleksiController::class, 'search']);
        Route::get('/peminjaman/koleksi/{id}', [CpKoleksiController::class, 'show'])
            ->whereNumber('id');

        Route::get('/laporan/peminjaman', [TrPeminjamanController::class, 'laporanPeminjaman']);
        Route::get('/peminjaman', [TrPeminjamanController::class, 'index']);
        Route::post('/peminjaman', [TrPeminjamanController::class, 'store']);
        Route::get('/peminjaman/{id}', [TrPeminjamanController::class, 'show'])
            ->whereNumber('id');
        Route::put('/peminjaman/{id}', [TrPeminjamanController::class, 'update'])
            ->whereNumber('id');
        Route::delete('/peminjaman/{id}', [TrPeminjamanController::class, 'destroy'])
            ->whereNumber('id');
    });

Route::middleware(['auth:sanctum', 'role.selected', 'access:pemusnahan_buku_manage'])
    ->group(function () {
        Route::get('/pemusnahan/cek-rusak', [TrPemusnahanBukuController::class, 'rusak']);
        Route::get('/pemusnahan/cek-hilang', [TrPemusnahanBukuController::class, 'hilang']);
        Route::get('/pemusnahan', [TrPemusnahanBukuController::class, 'index']);
        Route::post('/pemusnahan', [TrPemusnahanBukuController::class, 'store']);
        Route::get('/pemusnahan/{id}', [TrPemusnahanBukuController::class, 'show'])
            ->whereNumber('id');
        Route::put('/pemusnahan/{id}', [TrPemusnahanBukuController::class, 'update'])
            ->whereNumber('id');
        Route::delete('/pemusnahan/{id}', [TrPemusnahanBukuController::class, 'destroy'])
            ->whereNumber('id');
        Route::get('/laporan/pemusnahan', [TrPemusnahanBukuController::class, 'laporanPemusnahan']);
    });
