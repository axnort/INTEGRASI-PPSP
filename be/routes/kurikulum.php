<?php

use App\Http\Controllers\Kurikulum\DtNilaiController;
use App\Http\Controllers\Kurikulum\PresensiSiswaController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Kurikulum\MstKurikulumController;
use App\Http\Controllers\Kurikulum\RefProgramKeahlianController;
use App\Http\Controllers\Kurikulum\RefKonsentrasiKeahlianController;
use App\Http\Controllers\Kurikulum\MstMapelController;
use App\Http\Controllers\Kurikulum\MstKelasController;
use App\Http\Controllers\Kurikulum\MstTingkatController;
use App\Http\Controllers\Kurikulum\MstCapaianPembelajaranController;
use App\Http\Controllers\Kurikulum\MstTujuanPembelajaranController;
use App\Http\Controllers\Kurikulum\MstArahTujuanPembelajaranController;
use App\Http\Controllers\Kurikulum\SiswaKelasController;
use App\Http\Controllers\Kurikulum\GuruMapelController;
use App\Http\Controllers\Kurikulum\ModulAjarController;
use App\Http\Controllers\Kurikulum\MstKriteriaKetuntasanController;
use App\Http\Controllers\Kurikulum\MstKoleksiLaporanController;
use App\Http\Controllers\Kurikulum\RefTaController;
use App\Http\Controllers\Kurikulum\MitraPklController;
use App\Http\Controllers\Kurikulum\TrLessonPlanController;
use App\Http\Controllers\Kurikulum\PklSiswaController;
use App\Http\Controllers\Kurikulum\TrJabatanController;
use App\Http\Controllers\Kurikulum\TrJadwalController;
use App\Http\Controllers\Kurikulum\TrRaporController;
use App\Http\Controllers\Kurikulum\MstKaryawanController;
use App\Http\Controllers\Kurikulum\AasSessionController;
use App\Http\Controllers\Kurikulum\DashboardController;
use App\Http\Controllers\Kurikulum\RecommendationController;
use App\Http\Controllers\Kurikulum\LessonPlanAiController;
use App\Http\Controllers\Kurikulum\EwsController;
use App\Http\Controllers\Kurikulum\MstProtaController;
use App\Http\Controllers\Kurikulum\MstProsemController;
use App\Http\Controllers\Kurikulum\SiswaController;
use App\Http\Controllers\Kurikulum\WilayahController;
use App\Http\Controllers\Coffeeshop\JadwalCoffeeshopController;
use App\Http\Controllers\Coffeeshop\NilaiKinerjaCoffeeshopController;
use App\Http\Controllers\Coffeeshop\PresensiSiswaController as CoffeeshopPresensiSiswaController;


// use App\Http\Controllers\GuruMapelController;
// use App\Http\Controllers\PembimbingPklController;


// Local Branch : "AuthBranch"
// 20:00 - 3/25/2026
// Author : Gabriel
// Addded Role API : Login,middleware('auth:sanctum'),all middleware Role



/*
|--------------------------------------------------------------------------
| Public Routes
|--------------------------------------------------------------------------
*/

// Route::middleware('throttle:5,1')->post('/login', [AuthController::class, 'login']);

/*
|--------------------------------------------------------------------------
| Protected Routes
|--------------------------------------------------------------------------
*/



// Route::middleware(['auth:sanctum', 'log.access', 'log.activity'])->group(function () {
// Rute khusus untuk Siswa (tanpa role.selected)
Route::middleware(['auth:sanctum', 'check.kesiswaan:siswa', 'throttle:60,1'])->get('/dashboard/siswa', [DashboardController::class, 'siswa']);

Route::middleware(['auth:sanctum', 'role.selected'])->group(function () {

    // semua user yang sudah login
    // Route::get('/me', [AuthController::class, 'me']);
    // Route::post('/logout', [AuthController::class, 'logout']);

    // Dashboard endpoints (no access.menu middleware needed)
    Route::middleware('throttle:60,1')->get('/dashboard/waka-kurikulum', [DashboardController::class, 'wakaKurikulum'])->middleware('access.menu:dashboard_waka_read');
    Route::middleware('throttle:60,1')->get('/dashboard/wali-kelas', [DashboardController::class, 'waliKelas'])->middleware('access.menu:dashboard_wali_read');
    Route::middleware('throttle:60,1')->get('/dashboard/kepsek', [DashboardController::class, 'kepsek'])->middleware('access.menu:dashboard_kepsek_read');
    // Route::middleware('throttle:60,1')->get('/dashboard/siswa', [DashboardController::class, 'siswa'])->middleware('access.menu:dashboard_siswa_read');
    Route::middleware('throttle:60,1')->get('/dashboard/koordinator-pkl', [DashboardController::class, 'koordinatorPkl'])->middleware('access.menu:dashboard_pkl_read');
    Route::middleware('throttle:60,1')->get('/dashboard/guru-mapel', [DashboardController::class, 'guruMapel'])->middleware('access.menu:dashboard_guru_read');

    /*
    |--------------------------------------------------------------------------
    | Route khusus per menu
    |--------------------------------------------------------------------------
    */

    // KURIKULUM
    Route::prefix('kurikulum')->group(function () {
        Route::get('/search', [MstKurikulumController::class, 'search']);
        Route::get('/export', [MstKurikulumController::class, 'export'])->middleware(['access.menu:kurikulum_export', 'throttle:60,1']);
        Route::get('/', [MstKurikulumController::class, 'index']);
        Route::post('/create', [MstKurikulumController::class, 'store'])->middleware('access.menu:kurikulum_create');
        Route::get('/show/{mstKurikulum}', [MstKurikulumController::class, 'show'])->middleware('access.menu:kurikulum_read');
        Route::patch('/update/{mstKurikulum}', [MstKurikulumController::class, 'update'])->middleware('access.menu:kurikulum_update');
        Route::patch('/validate/{mstKurikulum}', [MstKurikulumController::class, 'validateKurikulum'])->middleware('access.menu:kurikulum_validate');
        Route::delete('/delete/{mstKurikulum}', [MstKurikulumController::class, 'destroy'])->middleware('access.menu:kurikulum_delete');

        // Karyawan (untuk dropdown di tambah guru pembimbing)
        Route::prefix('karyawan')->group(function () {
            Route::get('/', [MstKaryawanController::class, 'index']); 
            Route::get('/show/{mstKaryawan}', [MstKaryawanController::class, 'show']);
        });
    });

    // SISWA
    Route::prefix('siswa')->group(function () {
        Route::get('/search', [SiswaController::class, 'search']);
        Route::get('/form-options', [SiswaController::class, 'formOptions']);
        Route::get('/', [SiswaController::class, 'index']);
        Route::post('/create', [SiswaController::class, 'store'])->middleware('access.menu:siswa_create');
        Route::get('/show/{siswa}', [SiswaController::class, 'show'])->middleware('access.menu:siswa_read');
        Route::patch('/update/{siswa}', [SiswaController::class, 'update'])->middleware('access.menu:siswa_update');
        Route::delete('/delete/{siswa}', [SiswaController::class, 'destroy'])->middleware('access.menu:siswa_delete');
    });

    Route::prefix('wilayah')->group(function () {
        Route::get('/provinsi', [WilayahController::class, 'provinsi'])->middleware('access.menu:siswa_read');
        Route::get('/kota-kab', [WilayahController::class, 'kotaKab'])->middleware('access.menu:siswa_read');
        Route::get('/kecamatan', [WilayahController::class, 'kecamatan'])->middleware('access.menu:siswa_read');
        Route::get('/kelurahan', [WilayahController::class, 'kelurahan'])->middleware('access.menu:siswa_read');
    });

    // PROGRAM KEAHLIAN
    Route::prefix('program-keahlian')->group(function () {
        Route::get('/search', [RefProgramKeahlianController::class, 'search']);
        Route::get('/', [RefProgramKeahlianController::class, 'index']);
        Route::post('/create', [RefProgramKeahlianController::class, 'store'])->middleware('access.menu:program_keahlian_create');
        Route::get('/show/{refProgramKeahlian}', [RefProgramKeahlianController::class, 'show'])->middleware('access.menu:program_keahlian_read');
        Route::patch('/update/{refProgramKeahlian}', [RefProgramKeahlianController::class, 'update'])->middleware('access.menu:program_keahlian_update');
        Route::delete('/delete/{refProgramKeahlian}', [RefProgramKeahlianController::class, 'destroy'])->middleware('access.menu:program_keahlian_delete');
    });

    // KONSENTRASI KEAHLIAN
    Route::prefix('konsentrasi-keahlian')->group(function () {
        Route::get('/search', [RefKonsentrasiKeahlianController::class, 'search']);
        Route::get('/', [RefKonsentrasiKeahlianController::class, 'index']);
        Route::post('/create', [RefKonsentrasiKeahlianController::class, 'store'])->middleware('access.menu:konsentrasi_keahlian_create');
        Route::get('/show/{refKonsentrasiKeahlian}', [RefKonsentrasiKeahlianController::class, 'show'])->middleware('access.menu:konsentrasi_keahlian_read');
        Route::patch('/update/{refKonsentrasiKeahlian}', [RefKonsentrasiKeahlianController::class, 'update'])->middleware('access.menu:konsentrasi_keahlian_update');
        Route::delete('/delete/{refKonsentrasiKeahlian}', [RefKonsentrasiKeahlianController::class, 'destroy'])->middleware('access.menu:konsentrasi_keahlian_delete');
    });

    // MATA PELAJARAN
    Route::prefix('mapel')->group(function () {
        Route::get('/search', [MstMapelController::class, 'search']);
        Route::get('/', [MstMapelController::class, 'index']);
        Route::post('/create', [MstMapelController::class, 'store'])->middleware('access.menu:mapel_create');
        Route::post('/store-all-by-ta', [MstMapelController::class, 'storeAllByTa'])->middleware('access.menu:mapel_duplicate');
        Route::get('/show/{mstMapel}', [MstMapelController::class, 'show'])->middleware('access.menu:mapel_read');
        Route::patch('/update/{mstMapel}', [MstMapelController::class, 'update'])->middleware('access.menu:mapel_update');
        Route::delete('/delete/{mstMapel}', [MstMapelController::class, 'destroy'])->middleware('access.menu:mapel_delete');
    });

    // Tingkat
    Route::prefix('tingkat')->group(function () {
        Route::get('/search', [MstTingkatController::class, 'search']);
        Route::get('/', [MstTingkatController::class, 'index']);
        Route::post('/create', [MstTingkatController::class, 'store'])->middleware('access.menu:tingkat_create');
        Route::get('/show/{mstTingkat}', [MstTingkatController::class, 'show'])->middleware('access.menu:tingkat_read');
        Route::patch('/update/{mstTingkat}', [MstTingkatController::class, 'update'])->middleware('access.menu:tingkat_update');
        Route::delete('/delete/{mstTingkat}', [MstTingkatController::class, 'destroy'])->middleware('access.menu:tingkat_delete');
    });

    // KELAS
    Route::prefix('kelas')->group(function () {
        Route::get('/search', [MstKelasController::class, 'search']);
        Route::get('/', [MstKelasController::class, 'index']);
        Route::post('/create', [MstKelasController::class, 'store'])->middleware('access.menu:kelas_create');
        Route::get('/show/{mstKelas}', [MstKelasController::class, 'show'])->middleware('access.menu:kelas_read');
        Route::patch('/update/{mstKelas}', [MstKelasController::class, 'update'])->middleware('access.menu:kelas_update');
        Route::delete('/delete/{mstKelas}', [MstKelasController::class, 'destroy'])->middleware('access.menu:kelas_delete');
        Route::get('/wali-kelas-available', [MstKelasController::class, 'getAvailableWaliKelas'])->middleware('access.menu:kelas_wali_read');
        Route::get('/saya', [MstKelasController::class, 'kelasSaya']);
    });

    // CAPAIAN PEMBELAJARAN
    Route::prefix('cp')->group(function () {

        Route::get('/search', [MstCapaianPembelajaranController::class, 'search']);
        Route::get('/export', [MstCapaianPembelajaranController::class, 'export'])->middleware(['access.menu:cp_export', 'throttle:10,1']);

        Route::get('/', [MstCapaianPembelajaranController::class, 'index']);
        Route::post('/create', [MstCapaianPembelajaranController::class, 'store'])->middleware('access.menu:cp_create');
        Route::get('/show/{mstCapaianPembelajaran}', [MstCapaianPembelajaranController::class, 'show'])->middleware('access.menu:cp_read');
        Route::put('/update/{mstCapaianPembelajaran}', [MstCapaianPembelajaranController::class, 'update'])->middleware('access.menu:cp_update');
        Route::patch('/update/{mstCapaianPembelajaran}', [MstCapaianPembelajaranController::class, 'update'])->middleware('access.menu:cp_update');
        Route::delete('/delete/{mstCapaianPembelajaran}', [MstCapaianPembelajaranController::class, 'destroy'])->middleware('access.menu:cp_delete');
    });

    // TUJUAN PEMBELAJARAN
    Route::prefix('tp')->group(function () {

        Route::get('/search', [MstTujuanPembelajaranController::class, 'search']);
        Route::get('/export', [MstTujuanPembelajaranController::class, 'export'])->middleware(['access.menu:tp_export', 'throttle:10,1']);

        Route::get('/', [MstTujuanPembelajaranController::class, 'index']);
        Route::post('/create', [MstTujuanPembelajaranController::class, 'store'])->middleware('access.menu:tp_create');
        Route::get('/show/{mstTujuanPembelajaran}', [MstTujuanPembelajaranController::class, 'show'])->middleware('access.menu:tp_read');
        Route::patch('/update/{mstTujuanPembelajaran}', [MstTujuanPembelajaranController::class, 'update'])->middleware('access.menu:tp_update');
        Route::delete('/delete/{mstTujuanPembelajaran}', [MstTujuanPembelajaranController::class, 'destroy'])->middleware('access.menu:tp_delete');
    });

    // ARAH TUJUAN PEMBELAJARAN
    Route::prefix('atp')->group(function () {

        Route::get('/search', [MstArahTujuanPembelajaranController::class, 'search']);
        Route::get('/export', [MstArahTujuanPembelajaranController::class, 'export'])->middleware(['access.menu:atp_export', 'throttle:10,1']);
        Route::get('/tujuan-pembelajaran-options', [MstArahTujuanPembelajaranController::class, 'tujuanPembelajaranOptions']);

        Route::get('/', [MstArahTujuanPembelajaranController::class, 'index']);
        Route::post('/create', [MstArahTujuanPembelajaranController::class, 'store'])->middleware('access.menu:atp_create');
        Route::get('/show/{mstArahTujuanPembelajaran}', [MstArahTujuanPembelajaranController::class, 'show'])->middleware('access.menu:atp_read');
        Route::patch('/update/{mstArahTujuanPembelajaran}', [MstArahTujuanPembelajaranController::class, 'update'])->middleware('access.menu:atp_update');
        Route::delete('/delete/{mstArahTujuanPembelajaran}', [MstArahTujuanPembelajaranController::class, 'destroy'])->middleware('access.menu:atp_delete');
    });


    Route::prefix('prota')->group(function () {
        Route::get('/search', [MstProtaController::class, 'search']);
        Route::get('/export', [MstProtaController::class, 'exportPdf'])->middleware(['access.menu:prota_export', 'throttle:10,1']);

        Route::get('/', [MstProtaController::class, 'index']);
        Route::post('/create', [MstProtaController::class, 'store'])->middleware('access.menu:prota_create');
        Route::get('/show/{mstProta}', [MstProtaController::class, 'show'])->middleware('access.menu:prota_read');
        Route::patch('/update/{mstProta}', [MstProtaController::class, 'update'])->middleware('access.menu:prota_update');
        Route::patch('/verify/{mstProta}', [MstProtaController::class, 'verify'])->middleware('access.menu:prota_validate');
        Route::delete('/delete/{mstProta}', [MstProtaController::class, 'destroy'])->middleware('access.menu:prota_delete');
    });

    Route::prefix('prosem')->group(function () {
        Route::get('/search', [MstProsemController::class, 'search']);
        Route::get('/export', [MstProsemController::class, 'exportPdf'])->middleware(['access.menu:prosem_export', 'throttle:10,1']);

        Route::get('/', [MstProsemController::class, 'index']);
        Route::post('/create', [MstProsemController::class, 'store'])->middleware('access.menu:prosem_create');
        Route::get('/show/{mstProsem}', [MstProsemController::class, 'show'])->middleware('access.menu:prosem_read');
        Route::patch('/update/{mstProsem}', [MstProsemController::class, 'update'])->middleware('access.menu:prosem_update');
        Route::patch('/verify/{mstProsem}', [MstProsemController::class, 'verify'])->middleware('access.menu:prosem_validate');
        Route::delete('/delete/{mstProsem}', [MstProsemController::class, 'destroy'])->middleware('access.menu:prosem_delete');
    });

    // KRITERIA KETUNTASAN
    Route::prefix('kriteria-ketuntasan')->group(function () {
        Route::get('/search', [MstKriteriaKetuntasanController::class, 'search']);
        Route::get('/export', [MstKriteriaKetuntasanController::class, 'export'])->middleware(['access.menu:kktp_export', 'throttle:10,1']);

        Route::get('/', [MstKriteriaKetuntasanController::class, 'index']);
        Route::post('/create', [MstKriteriaKetuntasanController::class, 'store'])->middleware('access.menu:kktp_create');
        Route::get('/show/{mstKriteriaKetuntasan}', [MstKriteriaKetuntasanController::class, 'show'])->middleware('access.menu:kktp_read');
        Route::patch('/update/{mstKriteriaKetuntasan}', [MstKriteriaKetuntasanController::class, 'update'])->middleware('access.menu:kktp_update');
        Route::patch('/verify/{mstKriteriaKetuntasan}', [MstKriteriaKetuntasanController::class, 'verify'])->middleware('access.menu:kktp_validate');
        Route::delete('/delete/{mstKriteriaKetuntasan}', [MstKriteriaKetuntasanController::class, 'destroy'])->middleware('access.menu:kktp_delete');
    });

    // MODUL AJAR
    Route::prefix('modul-ajar')->group(function () {

        Route::get('/search', [ModulAjarController::class, 'search']);
        Route::get('/export', [ModulAjarController::class, 'exportPdf'])->middleware(['access.menu:modul_ajar_export', 'throttle:10,1']);

        Route::get('/', [ModulAjarController::class, 'index']);
        Route::post('/create', [ModulAjarController::class, 'store'])->middleware('access.menu:modul_ajar_create');
        Route::get('/show/{modulAjar}', [ModulAjarController::class, 'show'])->middleware('access.menu:modul_ajar_read');
        Route::patch('/update/{modulAjar}', [ModulAjarController::class, 'update'])->middleware('access.menu:modul_ajar_update');
        Route::delete('/delete/{modulAjar}', [ModulAjarController::class, 'destroy'])->middleware('access.menu:modul_ajar_delete');
    });

    // Route::prefix('ai')->group(function () {
    //     Route::get('/recommend-material/form-options', [RecommendationController::class, 'formOptions'])->middleware('access.menu:modul_ajar_read');
    //     Route::post('/recommend-material', [RecommendationController::class, 'recommend'])->middleware('access.menu:modul_ajar_read');
    // });

    // LESSON PLAN
    Route::prefix('kurikulum/lesson-plan')->group(function () {

        Route::get('/search', [TrLessonPlanController::class, 'search']);
        Route::get('/form-options', [TrLessonPlanController::class, 'formOptions']);

        Route::get('/export-rekap', [TrLessonPlanController::class, 'exportRekap'])->middleware(['access.menu:lesson_plan_export', 'throttle:10,1']);
        Route::get('/', [TrLessonPlanController::class, 'index']);
        Route::post('/create', [TrLessonPlanController::class, 'store'])->middleware('access.menu:lesson_plan_create');
        Route::get('/show/{lessonPlan}', [TrLessonPlanController::class, 'show'])->middleware('access.menu:lesson_plan_read');
        Route::get('/siswa/export-rekap', [TrLessonPlanController::class, 'exportRekapSiswa'])->middleware(['access.menu:rekap_lesson_plan_export', 'throttle:10,1']);
        Route::get('/siswa', [TrLessonPlanController::class, 'indexSiswa']);
        Route::get('/show/siswa/{lessonPlan}', [TrLessonPlanController::class, 'showSiswa']);
        Route::patch('/update/{lessonPlan}', [TrLessonPlanController::class, 'update'])->middleware('access.menu:lesson_plan_update');
        Route::patch('/validate/{lessonPlan}', [TrLessonPlanController::class, 'validasiLP'])->middleware('access.menu:lesson_plan_validate');
        Route::delete('/delete/{lessonPlan}', [TrLessonPlanController::class, 'destroy'])->middleware('access.menu:lesson_plan_delete');
    });

    // TAHUN AJARAN
    Route::prefix('ta')->group(function () {
        Route::get('/search', [RefTaController::class, 'search']);
        Route::get('/active', [RefTaController::class, 'active']);
        Route::get('/', [RefTaController::class, 'index']);
        Route::post('/create', [RefTaController::class, 'store'])->middleware('access.menu:ta_create');
        Route::get('/show/{refTa}', [RefTaController::class, 'show'])->middleware('access.menu:ta_read');
        Route::patch('/update/{refTa}', [RefTaController::class, 'update'])->middleware('access.menu:ta_update');
        Route::delete('/delete/{refTa}', [RefTaController::class, 'destroy'])->middleware('access.menu:ta_delete');
    });

    // Mitra PKL
    Route::prefix('mitra-pkl')->group(function () {

        Route::get('/search', [MitraPklController::class, 'search']);

        Route::get('/', [MitraPklController::class, 'index']);
        Route::post('/create', [MitraPklController::class, 'store'])->middleware('access.menu:mitra_pkl_create');
        Route::get('/show/{mitraPKL}', [MitraPklController::class, 'show'])->middleware('access.menu:mitra_pkl_read');
        Route::patch('/update/{mitraPKL}', [MitraPklController::class, 'update'])->middleware('access.menu:mitra_pkl_update');
        Route::delete('/delete/{mitraPKL}', [MitraPklController::class, 'destroy'])->middleware('access.menu:mitra_pkl_delete');
        Route::patch('/verify/{mitraPKL}', [MitraPklController::class, 'verify'])->middleware('access.menu:mitra_pkl_validate');
        Route::post('/submitPengajuan', [MitraPklController::class, 'submit']);
        Route::get('/statusPengajuan', [MitraPklController::class, 'status']);

        Route::patch('/updatePengajuan/{mitraPKL}', [MitraPklController::class, 'updateSubmission']);
        Route::patch('/cancelPengajuan/{mitraPKL}', [MitraPklController::class, 'cancel']);
    });

    //Plot Guru Mapel
    Route::prefix('guru-mapel')->group(function () {
        Route::get('/search', [GuruMapelController::class, 'search']);

        Route::get('/', [GuruMapelController::class, 'index']);
        Route::post('/create', [GuruMapelController::class, 'store'])->middleware('access.menu:guru_mapel_create');
        Route::get('/show/{guruMapel}', [GuruMapelController::class, 'show'])->middleware('access.menu:guru_mapel_read');
        Route::patch('/update/{guruMapel}', [GuruMapelController::class, 'update'])->middleware('access.menu:guru_mapel_update');
        Route::delete('/delete/{guruMapel}', [GuruMapelController::class, 'destroy'])->middleware('access.menu:guru_mapel_delete');
    });


    // PENEMPATAN SISWA
    Route::prefix('penempatan-siswa')->group(function () {
        // Route::get('/form-options', [SiswaKelasController::class, 'formOptions'])->middleware('access.menu:siswa_kelas_search');
        Route::get('/search', [SiswaKelasController::class, 'search']);
        Route::get('/', [SiswaKelasController::class, 'index']);
        Route::post('/create', [SiswaKelasController::class, 'store'])->middleware('access.menu:siswa_kelas_create');
        Route::get('/show/{siswaKelas}', [SiswaKelasController::class, 'show'])->middleware('access.menu:siswa_kelas_read');
        Route::patch('/update/{siswaKelas}', [SiswaKelasController::class, 'update'])->middleware('access.menu:siswa_kelas_update');
        Route::delete('/delete/{siswaKelas}', [SiswaKelasController::class, 'destroy'])->middleware('access.menu:siswa_kelas_delete');
        Route::get('/form-options', [SiswaKelasController::class, 'formOptions']);
    });

    //Nilai PKL Siswa
    Route::prefix('pklSiswa')->group(function () {
        Route::get('/search', [PklSiswaController::class, 'search']);

        Route::get('/program-options', [PklSiswaController::class, 'programOptions']);
        Route::get('/export-laporan-terverifikasi', [PklSiswaController::class, 'exportLaporanTerverifikasi'])->middleware(['access.menu:nilai_pkl_export', 'throttle:10,1']);
        Route::get('/export-format-penilaian', [PklSiswaController::class, 'exportFormatPenilaian'])->middleware(['access.menu:nilai_pkl_export', 'throttle:10,1']);
        Route::get('/download-template-laporan', [PklSiswaController::class, 'downloadTemplateLaporan'])->middleware(['access.menu:nilai_pkl_export', 'throttle:10,1']);
        Route::get('/', [PklSiswaController::class, 'index']);
        Route::post('/create', [PklSiswaController::class, 'store'])->middleware('access.menu:nilai_pkl_create');
        Route::get('/show/{pklSiswa}', [PklSiswaController::class, 'show'])->middleware('access.menu:nilai_pkl_read');
        Route::patch('/update/{pklSiswa}', [PklSiswaController::class, 'update'])->middleware('access.menu:nilai_pkl_update');
        Route::patch('/reset/{pklSiswa}', [PklSiswaController::class, 'resetNilai'])->middleware('access.menu:nilai_pkl_update');
        Route::delete('/delete/{pklSiswa}', [PklSiswaController::class, 'destroy'])->middleware('access.menu:nilai_pkl_delete');
        Route::patch('/validasi/{pklSiswa}', [PklSiswaController::class, 'validasi'])->middleware('access.menu:nilai_pkl_validate');
        Route::patch('/verify/{pklSiswa}', [PklSiswaController::class, 'verify'])->middleware('access.menu:nilai_pkl_verify');
    });

    Route::prefix('koleksi-laporan-pkl')->group(function () {
        Route::get('/periode-options', [MstKoleksiLaporanController::class, 'periodeOptions'])->middleware('access.menu:rekap_pkl_read');
        Route::get('/', [MstKoleksiLaporanController::class, 'index'])->middleware('access.menu:rekap_pkl_read');
        Route::get('/show/{mstKoleksiLaporan}', [MstKoleksiLaporanController::class, 'show'])->middleware('access.menu:rekap_pkl_read');
        Route::delete('/delete/{mstKoleksiLaporan}', [MstKoleksiLaporanController::class, 'destroy'])->middleware('access.menu:rekap_pkl_delete');
    });

    Route::prefix('pengajuan-siswa-pkl')->group(function () {
        Route::get('/siswa/me', [PklSiswaController::class, 'mySubmission']);
        Route::get('/siswa/laporan/me', [PklSiswaController::class, 'mySubmission']);
        Route::post('/siswa/submit', [PklSiswaController::class, 'submitBySiswa']);
        Route::patch('/siswa/update/{pklSiswa}', [PklSiswaController::class, 'updateBySiswa']);
        Route::post('/siswa/laporan/submit', [PklSiswaController::class, 'submitLaporanBySiswa']);
        Route::patch('/siswa/laporan/update/{pklSiswa}', [PklSiswaController::class, 'updateLaporanBySiswa']);
        Route::get('/siswa/laporan/export', [PklSiswaController::class, 'exportFormatPenilaian']);
    });

    //Plot PKL Siswa
    Route::prefix('pembagian-siswa')->group(function () {

        Route::get('/search', [PklSiswaController::class, 'search']);
        Route::get('/export-laporan-penempatan', [PklSiswaController::class, 'exportLaporanPenempatan'])->middleware(['access.menu:pkl_siswa_export', 'throttle:10,1']);

        Route::get('/form-options', [PklSiswaController::class, 'formOptions']);
        Route::get('/', [PklSiswaController::class, 'index']);
        Route::post('/create', [PklSiswaController::class, 'store'])->middleware('access.menu:pkl_siswa_create');
        Route::get('/show/{pklSiswa}', [PklSiswaController::class, 'show'])->middleware('access.menu:pkl_siswa_read');
        Route::patch('/update/{pklSiswa}', [PklSiswaController::class, 'assignPlot'])->middleware('access.menu:pkl_siswa_update');
        Route::delete('/delete/{pklSiswa}', [PklSiswaController::class, 'destroy'])->middleware('access.menu:pkl_siswa_delete');
    });

    //Plot Guru Pembimbing
    Route::prefix('plotgurupembimbing')->group(function () {

        Route::get('/search', [TrJabatanController::class, 'searchGuruPembimbing']);

        Route::get('/', [TrJabatanController::class, 'getGuruPembimbing']);
        Route::post('/create', [TrJabatanController::class, 'addGuruPembimbing'])->middleware('access.menu:pembimbing_create');
        Route::get('/show/{nip}', [TrJabatanController::class, 'show'])->middleware('access.menu:pembimbing_read');
        Route::patch('/update/{nip}', [TrJabatanController::class, 'updateGuruPembimbing'])->middleware('access.menu:pembimbing_update');
        Route::delete('/delete/{nip}', [TrJabatanController::class, 'removeGuruPembimbing'])->middleware('access.menu:pembimbing_delete');
        Route::post('/add', [PklSiswaController::class, 'addSiswaPKL'])->middleware('access.menu:add_siswa_pkl');
        Route::delete('/deleteSiswa/{siswaPKL}', [PklSiswaController::class, 'removeSiswaPKL'])->middleware('access.menu:remove_siswa_pkl');
        Route::get('/showSiswa/{nip}', [PklSiswaController::class, 'getSiswaByGuru'])->middleware('access.menu:pembimbing_read');
    });



    //Jadwal
    Route::prefix('jadwal')->group(function () {

        Route::get('/search', [TrJadwalController::class, 'search']);
        Route::get('/program-keahlian', [RefProgramKeahlianController::class, 'index']);
        Route::get('/kelas', [MstKelasController::class, 'index']);
        Route::get('/mapel', [MstMapelController::class, 'index']);
        Route::get('/karyawan', [MstKaryawanController::class, 'index']); 
        Route::prefix('guru-mapel')->group(function () {
            Route::get('/', [TrJabatanController::class, 'getGuruMapel'])->middleware('access.menu:jadwal_read');
            Route::post('/create', [TrJabatanController::class, 'addGuruMapel'])->middleware('access.menu:guru_mapel_create');
            Route::get('/show/{nip}', [TrJabatanController::class, 'show'])->middleware('access.menu:jadwal_read');
            Route::patch('/update/{nip}', [TrJabatanController::class, 'updateGuruMapel'])->middleware('access.menu:guru_mapel_update');
            Route::delete('/delete/{nip}', [TrJabatanController::class, 'removeGuruMapel'])->middleware('access.menu:guru_mapel_delete');
            Route::get('/search', [TrJabatanController::class, 'searchGuruMapel']);
        });

        Route::get('/', [TrJadwalController::class, 'index']);
        Route::post('/create', [TrJadwalController::class, 'store'])->middleware('access.menu:jadwal_create');
        Route::get('/show/{trJadwal}', [TrJadwalController::class, 'show'])->middleware('access.menu:jadwal_read');
        Route::patch('/update/{trJadwal}', [TrJadwalController::class, 'update'])->middleware('access.menu:jadwal_update');
        Route::delete('/delete/{trJadwal}', [TrJadwalController::class, 'destroy'])->middleware('access.menu:jadwal_delete');
    });

    Route::prefix('kelas')->group(function () {
        Route::prefix('wali-kelas')->group(function () {
            Route::get('/search', [TrJabatanController::class, 'searchWaliKelas']);
            Route::get('/', [TrJabatanController::class, 'getWaliKelas']);
            Route::post('/create', [TrJabatanController::class, 'addWaliKelas'])->middleware('access.menu:kelas_wali_read');
            Route::get('/show/{walikelas}', [TrJabatanController::class, 'show'])->middleware('access.menu:kelas_wali_read');
            Route::patch('/update/{walikelas}', [TrJabatanController::class, 'updateWaliKelas'])->middleware('access.menu:kelas_wali_read');
            Route::delete('/delete/{walikelas}', [TrJabatanController::class, 'removeWaliKelas'])->middleware('access.menu:kelas_wali_read');
        });
    });

    // //Plot Guru Wali-Kelas
    // Route::prefix('plotwalikelas')->group(function () {

    //     Route::get('/search', [TrJabatanController::class, 'searchRoleGuruPembimbing'])->middleware('access.menu:pembimbing_search');

    //     Route::get('/', [TrJabatanController::class, 'getRole'])->middleware('access.menu:pembimbing_read');
    //     Route::post('/create', [TrJabatanController::class, 'addRole'])->middleware('access.menu:pembimbing_create');
    //     Route::get('/show/{gurupembimbing}', [TrJabatanController::class, 'show'])->middleware('access.menu:pembimbing_read');
    //     Route::patch('/update/{gurupembimbing}', [TrJabatanController::class, 'updateRole'])->middleware('access.menu:pembimbing_update');
    //     Route::delete('/delete/{gurupembimbing}', [TrJabatanController::class, 'removeRole'])->middleware('access.menu:pembimbing_delete');
    //     Route::post('/add', [pklSiswaController::class, 'addSiswaPKL'])->middleware('access.menu:add_siswa_pkl');
    //     Route::delete('/deleteSiswa/{siswaPKL}', [pklSiswaController::class, 'removeSiswaPKL'])->middleware('access.menu:remove_siswa_pkl');
    //     Route::get('/showSiswa/{nip}', [pklSiswaController::class, 'getSiswaByGuru'])->middleware('access.menu:pembimbing_read');
    // });

    //Presensi Siswa
    Route::prefix('presensi-siswa')->group(function () {
        // Route::get('/siswa/rekap', [PresensiSiswaController::class, 'rekapPresensiGlobal'])->middleware('access.menu:presensi_siswa_read');
        // Route::get('/siswa/detail-mapel', [PresensiSiswaController::class, 'detailKehadiranPerMapel'])->middleware('access.menu:presensi_siswa_read');
        Route::get('/wali-kelas/rekap', [PresensiSiswaController::class, 'rekapPresensiKelas'])->middleware('access.menu:rekap_presensi_siswa_read');
        Route::get('/wali-kelas/siswa/{siswaKelas}/rekap', [PresensiSiswaController::class, 'rekapPresensiSiswaKelas'])->middleware('access.menu:rekap_presensi_siswa_read');
        Route::get('/guru/jadwal', [TrJadwalController::class, 'index']);
        Route::get('/guru/jadwal/show/{trJadwal}', [TrJadwalController::class, 'show'])->middleware('access.menu:presensi_siswa_read');
        Route::get('/guru/jadwal/show/{trJadwal}/siswa', [PresensiSiswaController::class, 'daftarSiswaJadwal'])->middleware('access.menu:presensi_siswa_read');
        Route::patch('/guru/jadwal/show/{trJadwal}/siswa', [PresensiSiswaController::class, 'simpanPresensiJadwal'])->middleware('access.menu:presensi_siswa_update');


        Route::get('/search', [PresensiSiswaController::class, 'search']);
        Route::get('/', [PresensiSiswaController::class, 'index']);
        Route::get('/show/{pklSiswa}', [PresensiSiswaController::class, 'detailKehadiranPerMapel'])->middleware('access.menu:presensi_siswa_read');
        Route::patch('/update/{pklSiswa}', [PresensiSiswaController::class, 'update'])->middleware('access.menu:presensi_siswa_update');
    });

    // Route::prefix('attendance-ai')->group(function () {
    //     Route::get('/', [AasSessionController::class, 'index'])->middleware('access.menu:presensi_siswa_read');
    //     Route::post('/detect', [AasSessionController::class, 'store'])->middleware('access.menu:presensi_siswa_update');
    //     Route::get('/show/{aasSession}', [AasSessionController::class, 'show'])->middleware('access.menu:presensi_siswa_read');
    //     Route::get('/show/{aasSession}/results', [AasSessionController::class, 'results'])->middleware('access.menu:presensi_siswa_read');
    //     Route::get('/show/{aasSession}/image', [AasSessionController::class, 'showImage'])->middleware('access.menu:presensi_siswa_read');
    //     Route::patch('/show/{aasSession}/confirm', [AasSessionController::class, 'confirm'])->middleware('access.menu:presensi_siswa_update');
    //     Route::patch('/show/{aasSession}/cancel', [AasSessionController::class, 'cancel'])->middleware('access.menu:presensi_siswa_update');
    //     Route::delete('/delete/{aasSession}', [AasSessionController::class, 'destroy'])->middleware('access.menu:presensi_siswa_update');
    // });

    // ews
    // Route::prefix('ews')->group(function () {
    //     Route::get('health', [EwsController::class, 'health']);
    //     Route::get('me', [EwsController::class, 'me']);
    //     Route::get('kelas/{id}', [EwsController::class, 'kelas']);
    //     Route::get('{nisn}', [EwsController::class, 'show']);
    // });

    //Nilai
    Route::prefix('nilai')->group(function () {

        Route::get('/search', [DtNilaiController::class, 'search']);

        Route::get('/kelas-options', [DtNilaiController::class, 'kelasOptionsByMapel']);
        Route::get('/kelas-mapel', [DtNilaiController::class, 'daftarNilaiKelasMapel']);

        Route::get('/', [DtNilaiController::class, 'index']);
        Route::post('/create', [DtNilaiController::class, 'store'])->middleware('access.menu:nilai_siswa_create');
        Route::get('/show/{dtNilai}', [DtNilaiController::class, 'show'])->middleware('access.menu:nilai_siswa_read');
        Route::patch('/update/{dtNilai}', [DtNilaiController::class, 'update'])->middleware('access.menu:nilai_siswa_update');
        Route::delete('/delete/{dtNilai}', [DtNilaiController::class, 'destroy'])->middleware('access.menu:nilai_siswa_delete');
        Route::post('/delete-komponen', [DtNilaiController::class, 'deleteByKomponen'])->middleware('access.menu:nilai_siswa_delete');
    });

    // Coffeeshop alias endpoints untuk menu kurikulum
    Route::prefix('coffeeshop')->group(function () {
        Route::get('/jadwal-coffeeshop', [JadwalCoffeeshopController::class, 'index'])
            ->middleware('access.menu:jadwal_coffeeshop_read');
        Route::get('/jadwal-coffeeshop/references', [JadwalCoffeeshopController::class, 'referenceData'])
            ->middleware('access.menu:jadwal_coffeeshop_read');

        Route::get('/presensi', [CoffeeshopPresensiSiswaController::class, 'index'])
            ->middleware('access.menu:presensi_coffeeshop_list');
        Route::get('/presensi/active-qr', [CoffeeshopPresensiSiswaController::class, 'activeQr'])
            ->middleware('access.menu:presensi_coffeeshop_list');

        Route::get('/nilai-kinerja', [NilaiKinerjaCoffeeshopController::class, 'index'])
            ->middleware('access.menu:nilai_kinerja_coffeeshop_read');
        Route::get('/nilai-kinerja/references', [NilaiKinerjaCoffeeshopController::class, 'references'])
            ->middleware('access.menu:nilai_kinerja_coffeeshop_read');
        Route::get('/nilai-kinerja/{nilaiKinerjaCoffeeshop}', [NilaiKinerjaCoffeeshopController::class, 'show'])
            ->middleware('access.menu:nilai_kinerja_coffeeshop_read')
            ->whereNumber('nilaiKinerjaCoffeeshop');
    });

    //raport
    Route::prefix('raport')->group(function () {
        Route::get('/daftar-siswa', [TrRaporController::class, 'daftarSiswa']);
        Route::get('/', [TrRaporController::class, 'index']); 
        Route::get('/show/{trRapor}', [TrRaporController::class, 'show'])->middleware('access.menu:rapor_read');

        Route::post('/proses-kalkulasi', [TrRaporController::class, 'prosesKalkulasiRapor'])->middleware('access.menu:rapor_read');
        Route::get('/daftar-kelas', [TrRaporController::class, 'daftarRaporKelas'])->middleware('access.menu:rapor_perkelas_sem_read');
        Route::get('/rekap-nilai-akademik', [TrRaporController::class, 'rekapNilaiAkademikKelas'])->middleware('access.menu:rapor_read');

        Route::patch('/update/{trRapor}', [TrRaporController::class, 'updateCatatanWaliKelas'])->middleware('access.menu:rapor_update');
        Route::patch('/reset/{trRapor}', [TrRaporController::class, 'resetFinalisasiRapor'])->middleware('access.menu:rapor_update');
        Route::get('/unduh/{idSiswaKelas}', [TrRaporController::class, 'cetakRaporSiswa'])->middleware(['access.menu:rapor_export', 'throttle:10,1']);
        Route::get('/kelola-nilai/{idSiswaKelas}', [TrRaporController::class, 'kelolaNilaiSiswa'])->middleware('access.menu:rapor_read');
        Route::post('/generate-catatan/{idSiswaKelas}', [TrRaporController::class, 'generateCatatanPerkembangan'])->middleware('access.menu:rapor_read');
        Route::post('/draft-wali-kelas/{idSiswaKelas}', [TrRaporController::class, 'simpanDraftWaliKelas'])->middleware('access.menu:rapor_read');
        Route::post('/verifikasi-wali-kelas/{idSiswaKelas}', [TrRaporController::class, 'verifikasiDraftWaliKelas'])->middleware('access.menu:rapor_read');
    });

    //generate laporan
    Route::prefix('generate-laporan')->group(function () {
        Route::get('/show', [TrRaporController::class, 'raporPerKelas'])->middleware('access.menu:rapor_perkelas_sem_read');
        Route::get('/unduh', [TrRaporController::class, 'cetakRaporPerKelas'])->middleware(['access.menu:rapor_perkelas_sem_export', 'throttle:10,1']);
    });

    // Log
    // Route::prefix('log')->middleware('access.menu:log_read')->group(function () {
    //     Route::get('/access', [AccessLogController::class, 'index']);
    //     Route::get('/access/filter-options', [AccessLogController::class, 'filterOptions']);
    //     Route::get('/activity', [ActivityLogController::class, 'index']);
    //     Route::get('/activity/filter-options', [ActivityLogController::class, 'filterOptions']);
    // });
});


// Password all Role : password123
// Email Waka       : waka@example.com
// Email Guru       : guru@example.com
// Email Wali Kelas : wali_kelas@example.com
// Email Kepsek     : kepsek@example.com
// Email Koord PKL  : koord_pkl@example.com
// Email Siswa      : siswa@example.com



// Make Data Dummy
// di Terminal : php artisan tinker
// Trus paste code dibawah :

// use App\Models\MstKaryawan;
// use Illuminate\Support\Facades\Hash;

// $users = [
//     ['email' => 'waka@example.com', 'role' => 'Waka'],
//     ['email' => 'guru@example.com', 'role' => 'Guru'],
//     ['email' => 'wali_kelas@example.com', 'role' => 'Wali Kelas'],
//     ['email' => 'kepsek@example.com', 'role' => 'Kepsek'],
//     ['email' => 'koord_pkl@example.com', 'role' => 'Koord PKL'],
//     ['email' => 'pembimbing_pkl@example.com', 'role' => 'Pembimbing PKL'],
// ];

// $no = 1;

// foreach ($users as $user) {
//     MstKaryawan::create([
//         'NIP_KARYAWAN' => 'KRY' . str_pad($no, 3, '0', STR_PAD_LEFT),
//         'NAMA_KARYAWAN' => $user['role'],
//         'EMAIL_KARYAWAN' => $user['email'],
//         'PASSWORD_KARYAWAN' => Hash::make('password123'),
//         'JABATAN_FUNGSIONAL' => $user['role'],
//         'NO_HP_KARYAWAN' => '08123456789',
//         'IS_DELETE' => 0,
//     ]);

//     $no++;
// }

// php artisan tinker --execute="App\Models\MstSiswa::create(['NAMA_SISWA_TETAP'=>'Siswa 1','NISN_SISWA'=>'0000000001','GENDER_SISWA'=>'L','PASSWORD_SISWA'=>Illuminate\Support\Facades\Hash::make('password123'),'IS_DELETE'=>0]);"
