<?php

use App\Http\Controllers\Coffeeshop\AuthController;
use App\Http\Controllers\Coffeeshop\AccessLogController;
use App\Http\Controllers\Coffeeshop\ActivityLogController;
use App\Http\Controllers\Coffeeshop\BahanBakuController;
use App\Http\Controllers\Coffeeshop\DtResepController;
use App\Http\Controllers\Coffeeshop\InventarisBarangCoffeeshopController;
use App\Http\Controllers\Coffeeshop\JadwalCoffeeshopController;
use App\Http\Controllers\Coffeeshop\LaporanCoffeeshopController;
use App\Http\Controllers\Coffeeshop\LogBarangCoffeeshopController;
use App\Http\Controllers\Coffeeshop\MenuCoffeeshopController;
use App\Http\Controllers\Coffeeshop\NilaiKinerjaCoffeeshopController;
use App\Http\Controllers\Coffeeshop\PromoController;
use App\Http\Controllers\Coffeeshop\PresensiSiswaController;

use App\Http\Controllers\Coffeeshop\RoleCoffeeshopController;
use App\Http\Controllers\Coffeeshop\StokMenuController;
use App\Http\Controllers\Coffeeshop\TrPembelianBahanBakuController;
use App\Http\Controllers\Coffeeshop\TrPenjualanCoffeeshopController;
use App\Http\Controllers\Coffeeshop\TrPengeluaranCoffeeshopController;
use App\Http\Controllers\Coffeeshop\TrPenjualanPetugasController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);

// Token exchange: SDM user (authenticated via main Sanctum) gets a Coffeeshop token
Route::middleware('auth:sanctum')->post('/auth/exchange', [AuthController::class, 'exchangeToken']);



Route::prefix('/orders')->group(function (): void {
    Route::post('/scan-qr', [TrPenjualanCoffeeshopController::class, 'scanQr']);
    Route::get('/menu', [TrPenjualanCoffeeshopController::class, 'menu']);
    Route::get('/cart', [TrPenjualanCoffeeshopController::class, 'viewCart']);
    Route::post('/cart', [TrPenjualanCoffeeshopController::class, 'addToCart']);
    Route::patch('/cart/{keranjangCoffeeshop}', [TrPenjualanCoffeeshopController::class, 'updateCart'])
        ->whereNumber('keranjangCoffeeshop');
    Route::delete('/cart/{keranjangCoffeeshop}', [TrPenjualanCoffeeshopController::class, 'removeCartItem'])
        ->whereNumber('keranjangCoffeeshop');
    Route::get('/promos', [TrPenjualanCoffeeshopController::class, 'promos']);
    Route::post('/checkout', [TrPenjualanCoffeeshopController::class, 'checkout']);
    Route::get('/status', [TrPenjualanCoffeeshopController::class, 'status']);
    Route::post('/confirm-payment', [TrPenjualanCoffeeshopController::class, 'confirmPayment']);
    Route::post('/confirm-done', [TrPenjualanCoffeeshopController::class, 'confirmDone']);
});

Route::middleware('auth.actor')->group(function (): void {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);
    Route::get('/access-logs', [AccessLogController::class, 'index']);
    Route::get('/access-logs/{accessLog}', [AccessLogController::class, 'show'])
        ->whereNumber('accessLog');
    Route::get('/activity-logs', [ActivityLogController::class, 'index']);
    Route::get('/activity-logs/{activityLog}', [ActivityLogController::class, 'show'])
        ->whereNumber('activityLog');
    Route::get('/presensi/active-qr', [PresensiSiswaController::class, 'activeQr']);
    Route::post('/presensi/scan', [PresensiSiswaController::class, 'scan']);

    Route::middleware('role.access:guru_koordinator,guru_pendamping,kitchen,kasir,barista,waiter')->group(function (): void {
        Route::get('/jadwal-coffeeshop', [JadwalCoffeeshopController::class, 'index']);
        Route::get('/jadwal-coffeeshop/references', [JadwalCoffeeshopController::class, 'referenceData']);
        Route::get('/inventaris/references', [InventarisBarangCoffeeshopController::class, 'references']);
        Route::get('/inventaris/log', [LogBarangCoffeeshopController::class, 'index']);
        Route::get('/inventaris/log/{logBarangCoffeeshop}', [LogBarangCoffeeshopController::class, 'show'])
            ->whereNumber('logBarangCoffeeshop');
    });

    Route::middleware('role.access:guru_koordinator,kasir,kitchen,barista,waiter')->group(function (): void {
        Route::get('/kasir/orders', [TrPenjualanPetugasController::class, 'index']);
        Route::get('/kasir/orders/{trPenjualanCoffeeshop}', [TrPenjualanPetugasController::class, 'show'])
            ->whereNumber('trPenjualanCoffeeshop');
        Route::patch('/kasir/orders/{trPenjualanCoffeeshop}/status', [TrPenjualanPetugasController::class, 'updateStatus'])
            ->whereNumber('trPenjualanCoffeeshop');
    });

    Route::middleware('role.access:guru_koordinator,kasir')->group(function (): void {
        Route::get('/kasir/orders/menu-options', [TrPenjualanPetugasController::class, 'menuOptions']);
        Route::post('/kasir/orders', [TrPenjualanPetugasController::class, 'store']);
        Route::patch('/kasir/orders/{trPenjualanCoffeeshop}', [TrPenjualanPetugasController::class, 'update'])
            ->whereNumber('trPenjualanCoffeeshop');
        Route::post('/kasir/orders/{trPenjualanCoffeeshop}/verify-order', [TrPenjualanPetugasController::class, 'verifyOrder'])
            ->whereNumber('trPenjualanCoffeeshop');
        Route::post('/kasir/orders/{trPenjualanCoffeeshop}/reject-order', [TrPenjualanPetugasController::class, 'rejectOrder'])
            ->whereNumber('trPenjualanCoffeeshop');
        Route::post('/kasir/orders/{trPenjualanCoffeeshop}/verify-payment', [TrPenjualanPetugasController::class, 'verifyPayment'])
            ->whereNumber('trPenjualanCoffeeshop');
        Route::post('/kasir/orders/{trPenjualanCoffeeshop}/reject-payment', [TrPenjualanPetugasController::class, 'rejectPayment'])
            ->whereNumber('trPenjualanCoffeeshop');
        Route::post('/kasir/orders/{trPenjualanCoffeeshop}/mark-ready', [TrPenjualanPetugasController::class, 'markReady'])
            ->whereNumber('trPenjualanCoffeeshop');
        Route::post('/kasir/orders/{trPenjualanCoffeeshop}/complete-processing', [TrPenjualanPetugasController::class, 'completeProcessing'])
            ->whereNumber('trPenjualanCoffeeshop');
        Route::post('/kasir/orders/{trPenjualanCoffeeshop}/mark-done', [TrPenjualanPetugasController::class, 'markDone'])
            ->whereNumber('trPenjualanCoffeeshop');
    });

     Route::middleware('role.access:kitchen,kasir,barista,waiter')->group(function (): void {
             Route::post('/inventaris/log', [LogBarangCoffeeshopController::class, 'store']);
        Route::patch('/inventaris/log/{logBarangCoffeeshop}', [LogBarangCoffeeshopController::class, 'update'])
            ->whereNumber('logBarangCoffeeshop');
        Route::delete('/inventaris/log/{logBarangCoffeeshop}', [LogBarangCoffeeshopController::class, 'destroy'])
            ->whereNumber('logBarangCoffeeshop');
    });


    Route::middleware('role.access:guru_koordinator')->group(function (): void {
        Route::get('/role-coffeeshop', [RoleCoffeeshopController::class, 'index']);
        Route::post('/role-coffeeshop', [RoleCoffeeshopController::class, 'store']);
        Route::get('/role-coffeeshop/{roleCoffeeshop}', [RoleCoffeeshopController::class, 'show']);
        Route::patch('/role-coffeeshop/{roleCoffeeshop}', [RoleCoffeeshopController::class, 'update']);
        Route::delete('/role-coffeeshop/{roleCoffeeshop}', [RoleCoffeeshopController::class, 'destroy']);

        Route::post('/jadwal-coffeeshop/siswa', [JadwalCoffeeshopController::class, 'storeSiswa']);
        Route::put('/jadwal-coffeeshop/siswa/{jadwalCoffeeshop}', [JadwalCoffeeshopController::class, 'updateSiswa']);
        Route::delete('/jadwal-coffeeshop/siswa/{jadwalCoffeeshop}', [JadwalCoffeeshopController::class, 'destroySiswa']);

        Route::post('/jadwal-coffeeshop/guru-pendamping', [JadwalCoffeeshopController::class, 'storeGuruPendamping']);
        Route::put('/jadwal-coffeeshop/guru-pendamping/{jadwalCoffeeshop}', [JadwalCoffeeshopController::class, 'updateGuruPendamping']);
        Route::delete('/jadwal-coffeeshop/guru-pendamping/{jadwalCoffeeshop}', [JadwalCoffeeshopController::class, 'destroyGuruPendamping']);

        Route::get('/inventaris', [InventarisBarangCoffeeshopController::class, 'index']);
        Route::post('/inventaris', [InventarisBarangCoffeeshopController::class, 'store']);

        Route::post('/bahan-baku', [BahanBakuController::class, 'store']);
        Route::post('/bahan-baku/import', [BahanBakuController::class, 'importExcel']);
        Route::patch('/bahan-baku/{bahanBaku}', [BahanBakuController::class, 'update'])
            ->whereNumber('bahanBaku');
        Route::delete('/bahan-baku/{bahanBaku}', [BahanBakuController::class, 'destroy'])
            ->whereNumber('bahanBaku');

        Route::get('/menu-coffeeshop', [MenuCoffeeshopController::class, 'index']);
        Route::post('/menu-coffeeshop', [MenuCoffeeshopController::class, 'store']);
        Route::post('/menu-coffeeshop/import', [MenuCoffeeshopController::class, 'importExcel']);
        Route::get('/menu-coffeeshop/{menuCoffeeshop}', [MenuCoffeeshopController::class, 'show'])
            ->whereNumber('menuCoffeeshop');
        Route::get('/menu-coffeeshop/{menuCoffeeshop}/hpp', [MenuCoffeeshopController::class, 'hpp'])
            ->whereNumber('menuCoffeeshop');
        Route::put('/menu-coffeeshop/{menuCoffeeshop}', [MenuCoffeeshopController::class, 'update'])
            ->whereNumber('menuCoffeeshop');
        Route::delete('/menu-coffeeshop/{menuCoffeeshop}', [MenuCoffeeshopController::class, 'destroy'])
            ->whereNumber('menuCoffeeshop');

        Route::get('/resep', [DtResepController::class, 'index']);
        Route::post('/resep', [DtResepController::class, 'store']);
        Route::post('/resep/import', [DtResepController::class, 'importExcel']);
        Route::get('/resep/{dtResep}', [DtResepController::class, 'show'])
            ->whereNumber('dtResep');
        Route::patch('/resep/{dtResep}', [DtResepController::class, 'update'])
            ->whereNumber('dtResep');
        Route::delete('/resep/{dtResep}', [DtResepController::class, 'destroy'])
            ->whereNumber('dtResep');

        Route::get('/stok-menu', [StokMenuController::class, 'index']);
        Route::get('/stok-menu/latest', [StokMenuController::class, 'latest']);
        Route::post('/stok-menu', [StokMenuController::class, 'store']);
        Route::get('/stok-menu/{stokMenu}', [StokMenuController::class, 'show'])
            ->whereNumber('stokMenu');
        Route::patch('/stok-menu/{stokMenu}', [StokMenuController::class, 'update'])
            ->whereNumber('stokMenu');
        Route::delete('/stok-menu/{stokMenu}', [StokMenuController::class, 'destroy'])
            ->whereNumber('stokMenu');

        Route::get('/promo', [PromoController::class, 'index']);
        Route::post('/promo', [PromoController::class, 'store']);
        Route::get('/promo/{promo}', [PromoController::class, 'show'])
            ->whereNumber('promo');
        Route::put('/promo/{promo}', [PromoController::class, 'update'])
            ->whereNumber('promo');
        Route::delete('/promo/{promo}', [PromoController::class, 'destroy'])
            ->whereNumber('promo');

        Route::get('/inventaris/{inventarisBarangCoffeeshop}', [InventarisBarangCoffeeshopController::class, 'show'])
            ->whereNumber('inventarisBarangCoffeeshop');
        Route::patch('/inventaris/{inventarisBarangCoffeeshop}', [InventarisBarangCoffeeshopController::class, 'update'])
            ->whereNumber('inventarisBarangCoffeeshop');
        Route::delete('/inventaris/{inventarisBarangCoffeeshop}', [InventarisBarangCoffeeshopController::class, 'destroy'])
            ->whereNumber('inventarisBarangCoffeeshop');
    });

    Route::middleware('role.access:guru_koordinator,guru_pendamping')->group(function (): void {
        Route::get('/bahan-baku', [BahanBakuController::class, 'index']);
        Route::get('/bahan-baku/{bahanBaku}', [BahanBakuController::class, 'show'])
            ->whereNumber('bahanBaku');

        Route::get('/pembelian-bahan-baku', [TrPembelianBahanBakuController::class, 'index']);
        Route::get('/pembelian-bahan-baku/{trPembelianBahanBaku}', [TrPembelianBahanBakuController::class, 'show'])
            ->whereNumber('trPembelianBahanBaku');

        Route::get('/pengeluaran', [TrPengeluaranCoffeeshopController::class, 'index']);
        Route::get('/pengeluaran/{trPengeluaranCoffeeshop}', [TrPengeluaranCoffeeshopController::class, 'show'])
            ->whereNumber('trPengeluaranCoffeeshop');

        //presensi 
        Route::get('/presensi', [PresensiSiswaController::class, 'index']);
        Route::patch('/presensi/verifikasi/{id_jadwal_coffeeshop}/{id_siswa_tetap}', [PresensiSiswaController::class, 'verifikasi'])
            ->whereNumber('id_jadwal_coffeeshop')
            ->whereNumber('id_siswa_tetap');

        Route::get('/nilai-kinerja', [NilaiKinerjaCoffeeshopController::class, 'index']);
        Route::get('/nilai-kinerja/references', [NilaiKinerjaCoffeeshopController::class, 'references']);
        Route::get('/nilai-kinerja/{nilaiKinerjaCoffeeshop}', [NilaiKinerjaCoffeeshopController::class, 'show'])
            ->whereNumber('nilaiKinerjaCoffeeshop');

        Route::get('/laporan/arus-kas', [LaporanCoffeeshopController::class, 'arusKas']);
        Route::get('/laporan/laba-rugi', [LaporanCoffeeshopController::class, 'labaRugi']);
        Route::get('/laporan/menu-paling-laris', [LaporanCoffeeshopController::class, 'menuPalingLaris']);
        Route::get('/laporan/menu-kurang-laku', [LaporanCoffeeshopController::class, 'menuKurangLaku']);
        Route::get('/laporan/presensi-siswa', [LaporanCoffeeshopController::class, 'presensiSiswa']);
        Route::get('/laporan/kinerja-siswa', [LaporanCoffeeshopController::class, 'kinerjaSiswa']);
    });

    Route::middleware('role.access:guru_pendamping')->group(function (): void {
   

        Route::post('/pembelian-bahan-baku', [TrPembelianBahanBakuController::class, 'store']);
        Route::patch('/pembelian-bahan-baku/{trPembelianBahanBaku}', [TrPembelianBahanBakuController::class, 'update'])
            ->whereNumber('trPembelianBahanBaku');
        Route::delete('/pembelian-bahan-baku/{trPembelianBahanBaku}', [TrPembelianBahanBakuController::class, 'destroy'])
            ->whereNumber('trPembelianBahanBaku');
        Route::post('/pembelian-bahan-baku/{trPembelianBahanBaku}/detail', [TrPembelianBahanBakuController::class, 'storeDetail'])
            ->whereNumber('trPembelianBahanBaku');
        Route::patch('/pembelian-bahan-baku/{trPembelianBahanBaku}/detail/{dtPembelianBahanBaku}', [TrPembelianBahanBakuController::class, 'updateDetail'])
            ->whereNumber('trPembelianBahanBaku')
            ->whereNumber('dtPembelianBahanBaku');
        Route::delete('/pembelian-bahan-baku/{trPembelianBahanBaku}/detail/{dtPembelianBahanBaku}', [TrPembelianBahanBakuController::class, 'destroyDetail'])
            ->whereNumber('trPembelianBahanBaku')
            ->whereNumber('dtPembelianBahanBaku');

        Route::post('/pengeluaran', [TrPengeluaranCoffeeshopController::class, 'store']);
        Route::patch('/pengeluaran/{trPengeluaranCoffeeshop}', [TrPengeluaranCoffeeshopController::class, 'update'])
            ->whereNumber('trPengeluaranCoffeeshop');
        Route::delete('/pengeluaran/{trPengeluaranCoffeeshop}', [TrPengeluaranCoffeeshopController::class, 'destroy'])
            ->whereNumber('trPengeluaranCoffeeshop');
        Route::post('/pengeluaran/{trPengeluaranCoffeeshop}/detail', [TrPengeluaranCoffeeshopController::class, 'storeDetail'])
            ->whereNumber('trPengeluaranCoffeeshop');
        Route::patch('/pengeluaran/{trPengeluaranCoffeeshop}/detail/{dtPengeluaranCoffeeshop}', [TrPengeluaranCoffeeshopController::class, 'updateDetail'])
            ->whereNumber('trPengeluaranCoffeeshop')
            ->whereNumber('dtPengeluaranCoffeeshop');
        Route::delete('/pengeluaran/{trPengeluaranCoffeeshop}/detail/{dtPengeluaranCoffeeshop}', [TrPengeluaranCoffeeshopController::class, 'destroyDetail'])
            ->whereNumber('trPengeluaranCoffeeshop')
            ->whereNumber('dtPengeluaranCoffeeshop');

        Route::post('/nilai-kinerja', [NilaiKinerjaCoffeeshopController::class, 'store']);
        Route::patch('/nilai-kinerja/{nilaiKinerjaCoffeeshop}', [NilaiKinerjaCoffeeshopController::class, 'update'])
            ->whereNumber('nilaiKinerjaCoffeeshop');
        Route::delete('/nilai-kinerja/{nilaiKinerjaCoffeeshop}', [NilaiKinerjaCoffeeshopController::class, 'destroy'])
            ->whereNumber('nilaiKinerjaCoffeeshop');
    });


    Route::middleware('role.access:guru_koordinator,guru_pendamping')->group(function (): void {
        Route::post('/presensi/generate-qr', [PresensiSiswaController::class, 'generateQR']);
    });

    Route::middleware('role.access:guru_koordinator')->group(function (): void {
        Route::patch('/nilai-kinerja/{nilaiKinerjaCoffeeshop}/verifikasi', [NilaiKinerjaCoffeeshopController::class, 'verify'])
            ->whereNumber('nilaiKinerjaCoffeeshop');
    });

    Route::middleware('role.access:guru_koordinator,guru_pendamping')->group(function (): void {
        Route::post('/pembelian-bahan-baku/penyesuaian-stok', [TrPembelianBahanBakuController::class, 'adjustStock']);
    });
});
