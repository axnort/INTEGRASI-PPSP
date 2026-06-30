<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Sarpras\DashboardController;
use App\Http\Controllers\Sarpras\DropdownController;
use App\Http\Controllers\Sarpras\RefKategoriBarangController;
use App\Http\Controllers\Sarpras\MstCoaController;
use App\Http\Controllers\Sarpras\RefPembelianController;
use App\Http\Controllers\Sarpras\RefPembelianCoaController;
use App\Http\Controllers\Sarpras\TrPembelianInventarisController;
use App\Http\Controllers\Sarpras\MstInventarisController;
use App\Http\Controllers\Sarpras\MstRuangController;
use App\Http\Controllers\Sarpras\TrPenempatanInventarisController;
use App\Http\Controllers\Sarpras\TrLaporanKerusakanController;
use App\Http\Controllers\Sarpras\MstKaryawanController;
use App\Http\Controllers\Sarpras\TrPeminjamanInventarisController;
use App\Http\Controllers\Sarpras\DtPeminjamanInventarisController;
use App\Http\Controllers\Sarpras\TrStockOpnameController;
use App\Http\Controllers\Sarpras\TrPenghapusanInventarisController;

/*
|--------------------------------------------------------------------------
| Sarpras API Routes
|--------------------------------------------------------------------------
| Semua route Sarpras diproteksi auth:sanctum dan role.selected.
| Akses per-endpoint dikontrol oleh middleware 'access' (AccessControlMiddleware)
| yang memvalidasi menu yang terdaftar di App\Menu enum.
*/

// Public: QR code inventaris (tanpa auth)
Route::get('/sarpras/public/inventaris/{kode}', [MstInventarisController::class, 'publicDetail']);

// Public: dropdown tanpa auth (opsional, bisa di-restrict sesuai kebutuhan)
Route::get('/sarpras/dropdown/ruangan',    [DropdownController::class, 'ruangan']);
Route::get('/sarpras/dropdown/inventaris', [DropdownController::class, 'inventaris']);

// Serve stored files menggunakan Storage facade (sama seperti modul lain)
Route::get('/sarpras/file/{path}', function ($path) {
    try {
        $disk = \Illuminate\Support\Facades\Storage::disk('public');
        if (!$disk->exists($path)) {
            return response()->json([
                'status' => false,
                'message' => 'Not Found',
                'errors' => 'File tidak ditemukan.'
            ], 404);
        }
        $mime = $disk->mimeType($path) ?: 'application/octet-stream';
        $contents = $disk->get($path);
        return response($contents, 200, ['Content-Type' => $mime]);
    } catch (\Exception $e) {
        return response()->json([
            'status' => false,
            'message' => 'Internal Server Error',
            'errors' => 'Gagal membaca file.'
        ], 500);
    }
})->where('path', '.*');

Route::middleware(['auth:sanctum', 'role.selected'])->group(function () {

    /*
    |--------------------------------------------------------------------------
    | AUTH / USER INFO (khusus Sarpras)
    |--------------------------------------------------------------------------
    | Endpoint ini mengembalikan role_name dari token kemampuan Sanctum
    | agar frontend Sarpras bisa menentukan roleCode tanpa bergantung
    | pada field jabatan_aktif dari KaryawanResource (yang dikelola dev lain).
    */
    Route::get('/sarpras/auth/role', function (\Illuminate\Http\Request $request) {
        $user = $request->user();
        $roleName = '';
        if ($user && $user->currentAccessToken()) {
            $abilities = $user->currentAccessToken()->abilities ?? [];
            foreach ($abilities as $ability) {
                if (str_starts_with($ability, 'role_name:')) {
                    $roleName = str_replace('role_name:', '', $ability);
                    break;
                }
            }
        }
        return response()->json(['role_name' => $roleName]);
    });

    /*
    |--------------------------------------------------------------------------
    | DASHBOARD SARPRAS
    |--------------------------------------------------------------------------
    */
    Route::get('/sarpras/dashboard',                                [DashboardController::class, 'index'])
        ->middleware('access:sarpras_dashboard_read');
    Route::get('/sarpras/dashboard/user',                           [DashboardController::class, 'userDashboard'])
        ->middleware('access:sarpras_dashboard_read');
    Route::get('/sarpras/dashboard/statistik-peminjaman',           [DashboardController::class, 'statistikPeminjaman'])
        ->middleware('access:sarpras_dashboard_read');
    Route::get('/sarpras/dashboard/notifikasi-peminjaman-disetujui',[DashboardController::class, 'notifikasiPeminjamanDisetujui'])
        ->middleware('access:sarpras_dashboard_read');
    Route::get('/sarpras/dashboard/monitoring-performa',            [DashboardController::class, 'monitoringPerforma'])
        ->middleware('access:sarpras_dashboard_read');

    /*
    |--------------------------------------------------------------------------
    | REF KATEGORI BARANG
    |--------------------------------------------------------------------------
    */
    Route::get('/sarpras/ref-kategori-barang',         [RefKategoriBarangController::class, 'index'])
        ->middleware('access:sarpras_kategori_read');
    Route::get('/sarpras/ref-kategori-barang/{id}',    [RefKategoriBarangController::class, 'show'])
        ->middleware('access:sarpras_kategori_read');
    Route::post('/sarpras/ref-kategori-barang/create', [RefKategoriBarangController::class, 'store'])
        ->middleware('access:sarpras_kategori_create');
    Route::post('/sarpras/ref-kategori-barang/update/{id}', [RefKategoriBarangController::class, 'update'])
        ->middleware('access:sarpras_kategori_update');
    Route::delete('/sarpras/ref-kategori-barang/delete/{id}', [RefKategoriBarangController::class, 'destroy'])
        ->middleware('access:sarpras_kategori_delete');

    /*
    |--------------------------------------------------------------------------
    | MST COA
    |--------------------------------------------------------------------------
    */
    Route::get('/sarpras/mst-coa',         [MstCoaController::class, 'index'])
        ->middleware('access:sarpras_coa_read');
    Route::get('/sarpras/mst-coa/{id}',    [MstCoaController::class, 'show'])
        ->middleware('access:sarpras_coa_read');
    Route::post('/sarpras/mst-coa/create', [MstCoaController::class, 'store'])
        ->middleware('access:sarpras_coa_create');
    Route::post('/sarpras/mst-coa/update/{id}', [MstCoaController::class, 'update'])
        ->middleware('access:sarpras_coa_update');
    Route::delete('/sarpras/mst-coa/delete/{id}', [MstCoaController::class, 'destroy'])
        ->middleware('access:sarpras_coa_delete');

    /*
    |--------------------------------------------------------------------------
    | REF PEMBELIAN
    |--------------------------------------------------------------------------
    */
    Route::get('/sarpras/ref-pembelian',     [RefPembelianController::class, 'index'])
        ->middleware('access:sarpras_pembelian_read');
    Route::get('/sarpras/ref-pembelian/{id}',[RefPembelianController::class, 'show'])
        ->middleware('access:sarpras_pembelian_read');
    Route::post('/sarpras/ref-pembelian/create', [RefPembelianController::class, 'store'])
        ->middleware('access:sarpras_pembelian_create');
    Route::post('/sarpras/ref-pembelian/update/{id}', [RefPembelianController::class, 'update'])
        ->middleware('access:sarpras_pembelian_update');
    Route::delete('/sarpras/ref-pembelian/delete/{id}', [RefPembelianController::class, 'destroy'])
        ->middleware('access:sarpras_pembelian_delete');

    /*
    |--------------------------------------------------------------------------
    | TRANSAKSI PEMBELIAN INVENTARIS
    |--------------------------------------------------------------------------
    */
    Route::get('/sarpras/tr-pembelian-inventaris',      [TrPembelianInventarisController::class, 'index'])
        ->middleware('access:sarpras_pembelian_read');
    Route::get('/sarpras/tr-pembelian-inventaris/{id}', [TrPembelianInventarisController::class, 'show'])
        ->middleware('access:sarpras_pembelian_read');
    Route::post('/sarpras/tr-pembelian-inventaris/create', [TrPembelianInventarisController::class, 'store'])
        ->middleware('access:sarpras_pembelian_create');
    Route::post('/sarpras/tr-pembelian-inventaris/update/{id}', [TrPembelianInventarisController::class, 'update'])
        ->middleware('access:sarpras_pembelian_update');
    Route::delete('/sarpras/tr-pembelian-inventaris/delete/{id}', [TrPembelianInventarisController::class, 'destroy'])
        ->middleware('access:sarpras_pembelian_delete');
    Route::post('/sarpras/tr-pembelian-inventaris/{id}/upload-nota', [TrPembelianInventarisController::class, 'uploadNota'])
        ->middleware('access:sarpras_pembelian_create');

    /*
    |--------------------------------------------------------------------------
    | MASTER INVENTARIS
    |--------------------------------------------------------------------------
    */
    Route::get('/sarpras/mst-inventaris',      [MstInventarisController::class, 'index'])
        ->middleware('access:sarpras_inventaris_read');
    Route::get('/sarpras/mst-inventaris/{id}', [MstInventarisController::class, 'show'])
        ->middleware('access:sarpras_inventaris_read');
    Route::post('/sarpras/mst-inventaris/create', [MstInventarisController::class, 'store'])
        ->middleware('access:sarpras_inventaris_create');
    Route::post('/sarpras/mst-inventaris/update/{id}', [MstInventarisController::class, 'update'])
        ->middleware('access:sarpras_inventaris_update');
    Route::delete('/sarpras/mst-inventaris/delete/{id}', [MstInventarisController::class, 'destroy'])
        ->middleware('access:sarpras_inventaris_delete');
    Route::delete('/sarpras/mst-inventaris/{id}/hapus-foto', [MstInventarisController::class, 'hapusFoto'])
        ->middleware('access:sarpras_inventaris_update');
    Route::post('/sarpras/mst-inventaris/{id}/jual', [MstInventarisController::class, 'jual'])
        ->middleware('access:sarpras_penjualan_update');

    /*
    |--------------------------------------------------------------------------
    | MASTER RUANGAN
    |--------------------------------------------------------------------------
    */
    Route::get('/sarpras/mst-ruang',              [MstRuangController::class, 'index'])
        ->middleware('access:sarpras_ruangan_read');
    Route::get('/sarpras/mst-ruang/fasilitas',    [MstRuangController::class, 'fasilitas'])
        ->middleware('access:sarpras_fasilitas_read');
    Route::get('/sarpras/mst-ruang/{id}',         [MstRuangController::class, 'show'])
        ->middleware('access:sarpras_ruangan_read');
    Route::get('/sarpras/mst-ruang/{id}/detail',  [MstRuangController::class, 'detail'])
        ->middleware('access:sarpras_ruangan_read');
    Route::post('/sarpras/mst-ruang/create',      [MstRuangController::class, 'store'])
        ->middleware('access:sarpras_ruangan_create');
    Route::post('/sarpras/mst-ruang/update/{id}', [MstRuangController::class, 'update'])
        ->middleware('access:sarpras_ruangan_update');
    Route::delete('/sarpras/mst-ruang/delete/{id}', [MstRuangController::class, 'destroy'])
        ->middleware('access:sarpras_ruangan_delete');

    /*
    |--------------------------------------------------------------------------
    | PENEMPATAN & MUTASI INVENTARIS
    |--------------------------------------------------------------------------
    */
    Route::get('/sarpras/tr-penempatan-inventaris',      [TrPenempatanInventarisController::class, 'index'])
        ->middleware('access:sarpras_mutasi_read');
    Route::get('/sarpras/tr-penempatan-inventaris/{id}', [TrPenempatanInventarisController::class, 'show'])
        ->middleware('access:sarpras_mutasi_read');
    Route::post('/sarpras/tr-penempatan-inventaris/create',      [TrPenempatanInventarisController::class, 'store'])
        ->middleware('access:sarpras_mutasi_create');
    Route::post('/sarpras/tr-penempatan-inventaris/update/{id}', [TrPenempatanInventarisController::class, 'update'])
        ->middleware('access:sarpras_mutasi_update');
    Route::delete('/sarpras/tr-penempatan-inventaris/delete/{id}', [TrPenempatanInventarisController::class, 'destroy'])
        ->middleware('access:sarpras_mutasi_delete');

    /*
    |--------------------------------------------------------------------------
    | LAPORAN KERUSAKAN
    |--------------------------------------------------------------------------
    */
    Route::get('/sarpras/tr-laporan-kerusakan',      [TrLaporanKerusakanController::class, 'index'])
        ->middleware('access:sarpras_kerusakan_read');
    Route::get('/sarpras/tr-laporan-kerusakan/{id}', [TrLaporanKerusakanController::class, 'show'])
        ->middleware('access:sarpras_kerusakan_read');
    Route::post('/sarpras/tr-laporan-kerusakan/create', [TrLaporanKerusakanController::class, 'store'])
        ->middleware('access:sarpras_kerusakan_create');
    Route::post('/sarpras/tr-laporan-kerusakan/update/{id}', [TrLaporanKerusakanController::class, 'update'])
        ->middleware('access:sarpras_kerusakan_update');
    Route::delete('/sarpras/tr-laporan-kerusakan/delete/{id}', [TrLaporanKerusakanController::class, 'destroy'])
        ->middleware('access:sarpras_kerusakan_delete');
    Route::post('/sarpras/tr-laporan-kerusakan/{id}/konfirmasi',  [TrLaporanKerusakanController::class, 'konfirmasiKerusakan'])
        ->middleware('access:sarpras_kerusakan_konfirmasi');
    Route::post('/sarpras/tr-laporan-kerusakan/{id}/selesai',     [TrLaporanKerusakanController::class, 'selesai'])
        ->middleware('access:sarpras_kerusakan_konfirmasi');
    Route::get('/sarpras/tr-laporan-kerusakan/{id}/berita-acara', [TrLaporanKerusakanController::class, 'beritaAcaraKerusakan'])
        ->middleware('access:sarpras_kerusakan_read');

    /*
    |--------------------------------------------------------------------------
    | PEMINJAMAN INVENTARIS
    |--------------------------------------------------------------------------
    */
    Route::get('/sarpras/tr-peminjaman-inventaris',      [TrPeminjamanInventarisController::class, 'index'])
        ->middleware('access:sarpras_peminjaman_read');
    Route::get('/sarpras/tr-peminjaman-inventaris/{id}', [TrPeminjamanInventarisController::class, 'show'])
        ->middleware('access:sarpras_peminjaman_read');
    Route::post('/sarpras/tr-peminjaman-inventaris/create', [TrPeminjamanInventarisController::class, 'store'])
        ->middleware('access:sarpras_peminjaman_create');
    Route::post('/sarpras/tr-peminjaman-inventaris/update/{id}', [TrPeminjamanInventarisController::class, 'update'])
        ->middleware('access:sarpras_peminjaman_update');
    Route::delete('/sarpras/tr-peminjaman-inventaris/delete/{id}', [TrPeminjamanInventarisController::class, 'destroy'])
        ->middleware('access:sarpras_peminjaman_delete');
    Route::post('/sarpras/tr-peminjaman-inventaris/{id}/konfirmasi',  [TrPeminjamanInventarisController::class, 'konfirmasi'])
        ->middleware('access:sarpras_peminjaman_konfirmasi');
    Route::get('/sarpras/tr-peminjaman-inventaris/{id}/berita-acara', [TrPeminjamanInventarisController::class, 'beritaAcara'])
        ->middleware('access:sarpras_peminjaman_read');
    Route::get('/sarpras/tr-peminjaman-inventaris/{id}/download-surat', [TrPeminjamanInventarisController::class, 'downloadSurat'])
        ->middleware('access:sarpras_peminjaman_read');

    /*
    |--------------------------------------------------------------------------
    | DETAIL PEMINJAMAN
    |--------------------------------------------------------------------------
    */
    Route::get('/sarpras/dt-peminjaman-inventaris',      [DtPeminjamanInventarisController::class, 'index'])
        ->middleware('access:sarpras_peminjaman_read');
    Route::get('/sarpras/dt-peminjaman-inventaris/{id}', [DtPeminjamanInventarisController::class, 'show'])
        ->middleware('access:sarpras_peminjaman_read');
    Route::post('/sarpras/dt-peminjaman-inventaris/create', [DtPeminjamanInventarisController::class, 'store'])
        ->middleware('access:sarpras_peminjaman_create');
    Route::post('/sarpras/dt-peminjaman-inventaris/update/{id}', [DtPeminjamanInventarisController::class, 'update'])
        ->middleware('access:sarpras_peminjaman_update');
    Route::delete('/sarpras/dt-peminjaman-inventaris/delete/{id}', [DtPeminjamanInventarisController::class, 'destroy'])
        ->middleware('access:sarpras_peminjaman_delete');
    Route::post('/sarpras/dt-peminjaman-inventaris/{id}/kondisi-sebelum', [DtPeminjamanInventarisController::class, 'updateKondisiSebelum'])
        ->middleware('access:sarpras_peminjaman_update');
    Route::post('/sarpras/dt-peminjaman-inventaris/{id}/kondisi-sesudah', [DtPeminjamanInventarisController::class, 'updateKondisiSesudah'])
        ->middleware('access:sarpras_peminjaman_update');

    /*
    |--------------------------------------------------------------------------
    | STOCK OPNAME
    |--------------------------------------------------------------------------
    */
    Route::get('/sarpras/tr-stock-opname',          [TrStockOpnameController::class, 'index'])
        ->middleware('access:sarpras_stock_opname_read');
    Route::get('/sarpras/tr-stock-opname/laporan',  [TrStockOpnameController::class, 'laporan'])
        ->middleware('access:sarpras_laporan_read');
    Route::get('/sarpras/tr-stock-opname/{id}',     [TrStockOpnameController::class, 'show'])
        ->middleware('access:sarpras_stock_opname_read');
    Route::post('/sarpras/tr-stock-opname/create',  [TrStockOpnameController::class, 'store'])
        ->middleware('access:sarpras_stock_opname_create');
    Route::post('/sarpras/tr-stock-opname/update/{id}', [TrStockOpnameController::class, 'update'])
        ->middleware('access:sarpras_stock_opname_update');
    Route::delete('/sarpras/tr-stock-opname/delete/{id}', [TrStockOpnameController::class, 'destroy'])
        ->middleware('access:sarpras_stock_opname_delete');

    /*
    |--------------------------------------------------------------------------
    | PENGHAPUSAN / PENJUALAN ASET
    |--------------------------------------------------------------------------
    */
    Route::get('/sarpras/tr-penghapusan-inventaris',         [TrPenghapusanInventarisController::class, 'index'])
        ->middleware('access:sarpras_penjualan_read');
    Route::get('/sarpras/tr-penghapusan-inventaris/laporan', [TrPenghapusanInventarisController::class, 'laporan'])
        ->middleware('access:sarpras_laporan_read');
    Route::get('/sarpras/tr-penghapusan-inventaris/{id}',    [TrPenghapusanInventarisController::class, 'show'])
        ->middleware('access:sarpras_penjualan_read');
    Route::post('/sarpras/tr-penghapusan-inventaris/create', [TrPenghapusanInventarisController::class, 'store'])
        ->middleware('access:sarpras_penjualan_create');
    Route::post('/sarpras/tr-penghapusan-inventaris/update/{id}', [TrPenghapusanInventarisController::class, 'update'])
        ->middleware('access:sarpras_penjualan_update');
    Route::delete('/sarpras/tr-penghapusan-inventaris/delete/{id}', [TrPenghapusanInventarisController::class, 'destroy'])
        ->middleware('access:sarpras_penjualan_delete');
    Route::post('/sarpras/tr-penghapusan-inventaris/{id}/jual', [TrPenghapusanInventarisController::class, 'jualBarang'])
        ->middleware('access:sarpras_penjualan_update');
    Route::post('/sarpras/tr-penghapusan-inventaris/{id}/terjual', [TrPenghapusanInventarisController::class, 'tandaiTerjual'])
        ->middleware('access:sarpras_penjualan_update');
    Route::post('/sarpras/tr-penghapusan-inventaris/{id}/konfirmasi', [TrPenghapusanInventarisController::class, 'konfirmasi'])
        ->middleware('access:sarpras_penjualan_konfirmasi');
});
