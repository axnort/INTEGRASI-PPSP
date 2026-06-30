<?php

use App\Http\Controllers\DokumenKaryawanController;
use App\Http\Controllers\DokumenPrestasiPelatihanController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::post('/auth/login', [\App\Http\Controllers\AuthController::class, 'login']);
Route::post('/lupa-password', [\App\Http\Controllers\AuthController::class, 'forgotPassword']);
Route::post('/signature/validate', [\App\Http\Controllers\SignatureQrController::class, 'validate']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/auth/logout', [\App\Http\Controllers\AuthController::class, 'logout']);
    Route::post('/auth/select-role', [\App\Http\Controllers\AuthController::class, 'selectRole']);
    Route::post('/auth/change-role', [\App\Http\Controllers\AuthController::class, 'changeRole']);

    Route::middleware('role.selected')->group(function () {
        Route::get('/jabatan', [\App\Http\Controllers\JabatanController::class, 'index'])->middleware('access:jabatan_read');
        Route::get('/jabatan/{id_jabatan}', [\App\Http\Controllers\JabatanController::class, 'show'])->middleware('access:jabatan_read');
        Route::post('/jabatan/create', [\App\Http\Controllers\JabatanController::class, 'store'])->middleware('access:jabatan_create');
        Route::put('/jabatan/update/{id_jabatan}', [\App\Http\Controllers\JabatanController::class, 'update'])->middleware('access:jabatan_update');
        Route::delete('/jabatan/{id_jabatan}', [\App\Http\Controllers\JabatanController::class, 'destroy'])->middleware('access:jabatan_delete');

        Route::get('/unit', [\App\Http\Controllers\UnitController::class, 'index'])->middleware('access:unit_read');
        Route::get('/unit/{id_unit}', [\App\Http\Controllers\UnitController::class, 'show'])->middleware('access:unit_read');
        Route::post('/unit/create', [\App\Http\Controllers\UnitController::class, 'store'])->middleware('access:unit_create');
        Route::put('/unit/update/{id_unit}', [\App\Http\Controllers\UnitController::class, 'update'])->middleware('access:unit_update');
        Route::delete('/unit/{id_unit}', [\App\Http\Controllers\UnitController::class, 'destroy'])->middleware('access:unit_delete');

        Route::get('/karyawan', [\App\Http\Controllers\KaryawanController::class, 'index'])->middleware('access:karyawan_read');
        Route::post('/karyawan/create', [\App\Http\Controllers\KaryawanController::class, 'store'])->middleware('access:karyawan_create');
        Route::post('/karyawan/ganti-password', [\App\Http\Controllers\AuthController::class, 'changePassword']);
        Route::post('/karyawan/assign-jabatan', [\App\Http\Controllers\KaryawanController::class, 'assignJabatan'])->middleware('access:assign_jabatan');
        Route::post('/karyawan/batch-attach-jabatan', [\App\Http\Controllers\KaryawanController::class, 'batchAttachJabatan'])->middleware('access:assign_jabatan');
        Route::delete('/karyawan/unassign-jabatan', [\App\Http\Controllers\KaryawanController::class, 'unassignJabatan'])->middleware('access:assign_jabatan');
        Route::get('/karyawan/saya', [\App\Http\Controllers\KaryawanController::class, 'showCurrent']);
        Route::get('/karyawan/export/{nip_karyawan}', [\App\Http\Controllers\FileExportController::class, 'karyawanExport'])->middleware('access:export_karyawan');
        Route::get('/karyawan/{nip_karyawan}', [\App\Http\Controllers\KaryawanController::class, 'show'])->middleware('access:karyawan_read');
        Route::put('/karyawan/update/{nip_karyawan}', [\App\Http\Controllers\KaryawanController::class, 'update'])->middleware('access:karyawan_update');
        Route::delete('/karyawan/{nip_karyawan}', [\App\Http\Controllers\KaryawanController::class, 'destroy'])->middleware('access:karyawan_delete');
        Route::get('/karyawan/id-card/{nip_karyawan}', [\App\Http\Controllers\FileExportController::class, 'idCardExport'])->middleware('access:export_id_card');

        Route::get('/jurnal-guru/export/{id_jurnal_mengajar}', [\App\Http\Controllers\FileExportController::class, 'jurnalGuruExport'])->middleware('access:export_jurnal_guru');

        Route::get('/jurnal-manajemen', [\App\Http\Controllers\JurnalManajemenController::class, 'index'])->middleware('access:jurnal_manajemen_read');
        Route::post('/jurnal-manajemen/create', [\App\Http\Controllers\JurnalManajemenController::class, 'store'])->middleware('access:jurnal_manajemen_create');
        Route::get('/jurnal-manajemen/{id_jurnal_manajemen}', [\App\Http\Controllers\JurnalManajemenController::class, 'show'])->middleware('access:jurnal_manajemen_read');
        Route::put('/jurnal-manajemen/update/{id_jurnal_manajemen}', [\App\Http\Controllers\JurnalManajemenController::class, 'update'])->middleware('access:jurnal_manajemen_update');
        Route::delete('/jurnal-manajemen/{id_jurnal_manajemen}', [\App\Http\Controllers\JurnalManajemenController::class, 'destroy'])->middleware('access:jurnal_manajemen_delete');
        Route::get('/jurnal-manajemen/export/{id_jurnal_manajemen}', [\App\Http\Controllers\FileExportController::class, 'jurnalManajemenExport'])->middleware('access:export_jurnal_manajemen');
        Route::put('/jurnal-manajemen/validate/{id_jurnal_manajemen}', [\App\Http\Controllers\JurnalManajemenController::class, 'validateJurnal'])->middleware('access:jurnal_manajemen_validate');
        Route::put('/jurnal-manajemen/reject/{id_jurnal_manajemen}', [\App\Http\Controllers\JurnalManajemenController::class, 'rejectJurnal'])->middleware('access:jurnal_manajemen_reject');
        Route::put('/jurnal-manajemen/sign/{id_jurnal_manajemen}', [\App\Http\Controllers\JurnalManajemenController::class, 'signJurnal'])->middleware('access:jurnal_manajemen_sign');

        Route::get('/jurnal-wali', [\App\Http\Controllers\JurnalWaliController::class, 'index'])->middleware('access:jurnal_wali_read');
        Route::post('/jurnal-wali/create', [\App\Http\Controllers\JurnalWaliController::class, 'store'])->middleware('access:jurnal_wali_create');
        Route::get('/jurnal-wali/{id_jurnal_wali}', [\App\Http\Controllers\JurnalWaliController::class, 'show'])->middleware('access:jurnal_wali_read');
        Route::put('/jurnal-wali/update/{id_jurnal_wali}', [\App\Http\Controllers\JurnalWaliController::class, 'update'])->middleware('access:jurnal_wali_update');
        Route::delete('/jurnal-wali/{id_jurnal_wali}', [\App\Http\Controllers\JurnalWaliController::class, 'destroy'])->middleware('access:jurnal_wali_delete');
        Route::get('/jurnal-wali/export/{id_jurnal_wali}', [\App\Http\Controllers\FileExportController::class, 'jurnalWaliExport'])->middleware('access:export_jurnal_wali');
        Route::put('/jurnal-wali/validate/{id_jurnal_wali}', [\App\Http\Controllers\JurnalWaliController::class, 'validateJurnal'])->middleware('access:jurnal_wali_validate');
        Route::put('/jurnal-wali/reject/{id_jurnal_wali}', [\App\Http\Controllers\JurnalWaliController::class, 'rejectJurnal'])->middleware('access:jurnal_wali_reject');
        Route::put('/jurnal-wali/sign/{id_jurnal_wali}', [\App\Http\Controllers\JurnalWaliController::class, 'signJurnal'])->middleware('access:jurnal_wali_sign');

        Route::get('/evaluasi-mandiri', [\App\Http\Controllers\EvaluasiMandiriController::class, 'index'])->middleware('access:evaluasi_mandiri_read');
        Route::post('/evaluasi-mandiri/create', [\App\Http\Controllers\EvaluasiMandiriController::class, 'store'])->middleware('access:evaluasi_mandiri_create');
        Route::get('/evaluasi-mandiri/{id_tr_evaluasi_mandiri}', [\App\Http\Controllers\EvaluasiMandiriController::class, 'show'])->middleware('access:evaluasi_mandiri_read');
        Route::put('/evaluasi-mandiri/update/{id_tr_evaluasi_mandiri}', [\App\Http\Controllers\EvaluasiMandiriController::class, 'update'])->middleware('access:evaluasi_mandiri_update');
        Route::delete('/evaluasi-mandiri/{id_tr_evaluasi_mandiri}', [\App\Http\Controllers\EvaluasiMandiriController::class, 'destroy'])->middleware('access:evaluasi_mandiri_delete');
        Route::get('/evaluasi-mandiri/export/{id_tr_evaluasi_mandiri}', [\App\Http\Controllers\FileExportController::class, 'evaluasiMandiriExport'])->middleware('access:export_evaluasi_mandiri');
        Route::put('/evaluasi-mandiri/validate/{id_tr_evaluasi_mandiri}', [\App\Http\Controllers\EvaluasiMandiriController::class, 'validateEval'])->middleware('access:evaluasi_mandiri_validate');
        Route::put('/evaluasi-mandiri/reject/{id_tr_evaluasi_mandiri}', [\App\Http\Controllers\EvaluasiMandiriController::class, 'rejectEval'])->middleware('access:evaluasi_mandiri_reject');
        Route::put('/evaluasi-mandiri/sign/{id_tr_evaluasi_mandiri}', [\App\Http\Controllers\EvaluasiMandiriController::class, 'signEval'])->middleware('access:evaluasi_mandiri_sign');

        // Jurnal Karyawan
        Route::get('/jurnal-karyawan', [\App\Http\Controllers\JurnalKaryawanController::class, 'index'])->middleware('access:jurnal_karyawan_read');
        Route::post('/jurnal-karyawan/create', [\App\Http\Controllers\JurnalKaryawanController::class, 'store'])->middleware('access:jurnal_karyawan_create');
        Route::get('/jurnal-karyawan/{id_tr_jurnal_karyawan}', [\App\Http\Controllers\JurnalKaryawanController::class, 'show'])->middleware('access:jurnal_karyawan_read');
        Route::put('/jurnal-karyawan/update/{id_tr_jurnal_karyawan}', [\App\Http\Controllers\JurnalKaryawanController::class, 'update'])->middleware('access:jurnal_karyawan_update');
        Route::delete('/jurnal-karyawan/{id_tr_jurnal_karyawan}', [\App\Http\Controllers\JurnalKaryawanController::class, 'destroy'])->middleware('access:jurnal_karyawan_delete');
        Route::get('/jurnal-karyawan/export/{id_tr_jurnal_karyawan}', [\App\Http\Controllers\FileExportController::class, 'jurnalKaryawanExport'])->middleware('access:export_jurnal_karyawan');
        Route::put('/jurnal-karyawan/validate/{id_tr_jurnal_karyawan}', [\App\Http\Controllers\JurnalKaryawanController::class, 'validateJurnal'])->middleware('access:jurnal_karyawan_validate');
        Route::put('/jurnal-karyawan/reject/{id_tr_jurnal_karyawan}', [\App\Http\Controllers\JurnalKaryawanController::class, 'rejectJurnal'])->middleware('access:jurnal_karyawan_reject');
        Route::put('/jurnal-karyawan/sign/{id_tr_jurnal_karyawan}', [\App\Http\Controllers\JurnalKaryawanController::class, 'signJurnal'])->middleware('access:jurnal_karyawan_sign');
        Route::get('/pkg/export/{id_tr_pkg}', [\App\Http\Controllers\FileExportController::class, 'pkgExport'])->middleware('access:export_pkg');
        Route::get('/pkg/export-guru/{nip_karyawan}', [\App\Http\Controllers\FileExportController::class, 'pkgExportByGuru'])->middleware('access:export_pkg');


        Route::get('/si/', [\App\Http\Controllers\SiController::class, 'index'])->middleware('access:si_read');
        Route::get('/si/{id_si}', [\App\Http\Controllers\SiController::class, 'show'])->middleware('access:si_read');
        Route::post('/si/create', [\App\Http\Controllers\SiController::class, 'store'])->middleware('access:si_create');
        Route::put('/si/{id_si}', [\App\Http\Controllers\SiController::class, 'update'])->middleware('access:si_update');
        Route::delete('/si/{id_si}', [\App\Http\Controllers\SiController::class, 'destroy'])->middleware('access:si_delete');

        Route::get('/si-menu/', [\App\Http\Controllers\SiMenuController::class, 'index'])->middleware('access:si_menu_read');
        Route::get('/si-menu/{id_si_menu}', [\App\Http\Controllers\SiMenuController::class, 'show'])->middleware('access:si_menu_read');
        Route::post('/si-menu/create', [\App\Http\Controllers\SiMenuController::class, 'store'])->middleware('access:si_menu_create');
        Route::put('/si-menu/{id_si_menu}', [\App\Http\Controllers\SiMenuController::class, 'update'])->middleware('access:si_menu_update');
        Route::delete('/si-menu/{id_si_menu}', [\App\Http\Controllers\SiMenuController::class, 'destroy'])->middleware('access:si_menu_delete');

        Route::post('/access/assign-menu', [\App\Http\Controllers\AccessController::class, 'assignMenu'])->middleware('access:assign_menu');

        // PKG endpoints — PENTING: route spesifik harus di-declare SEBELUM wildcard /pkg/{id_tr_pkg}
        // ENDPOINT UNTUK PENGISIAN PKG
        // Route::get('/pkg/teachers', [\App\Http\Controllers\PKGController::class, 'teachers']);
        Route::get('/pkg/my-history', [\App\Http\Controllers\PKGController::class, 'myHistory'])->middleware('access:pkg_create');
        Route::get('/pkg/items', [\App\Http\Controllers\PKGController::class, 'getMstItems'])->middleware('access:pkg_read');
        Route::get('/pkg/my-assignments', [\App\Http\Controllers\PKGController::class, 'myAssignments'])->middleware("access:pkg_create");
        Route::put('/pkg/retract/{id_tr_pkg}', [\App\Http\Controllers\PKGController::class, 'retract'])->middleware("access:pkg_update");
        Route::put('/pkg/repair/{id_tr_pkg}', [\App\Http\Controllers\PKGController::class, 'repair'])->middleware("access:pkg_update");
        Route::get('/pkg/result/{nip_karyawan}', [\App\Http\Controllers\PKGController::class, 'result'])->middleware('access:pkg_read');
        // Route::get('/pkg/schedule', [\App\Http\Controllers\PKGController::class, 'getSchedule']);

        // ENDPOINT UNTUK PENJADWALAN PKG
        Route::post('/pkg/random-schedule', [\App\Http\Controllers\PKGController::class, 'randomSchedule'])->middleware("access:pkg_random_schedule");
        Route::get('/pkg/all-schedule', [\App\Http\Controllers\PKGController::class, 'allSchedule'])->middleware("access:pkg_all_schedule_read");
        Route::get('/pkg/get-jadwal-guru/{nip_karyawan}', [\App\Http\Controllers\PKGController::class, 'getJadwal'])->middleware("access:get_jadwal_guru");
        Route::get('/pkg/available-evaluator/{id_tr_jadwal}', [\App\Http\Controllers\PKGController::class, 'availableEvaluator'])->middleware("access:get_avaiable_evaluator");
        Route::put('/pkg/update-schedule', [\App\Http\Controllers\PKGController::class, 'updateSchedule'])->middleware("access:pkg_update_schedule");
        Route::delete('/pkg/delete-schedule/{id_tr_pkg}', [\App\Http\Controllers\PKGController::class, 'deleteSchedule'])->middleware("access:delete_schedule");
        Route::post('/pkg/create-manual-schedule', [\App\Http\Controllers\PKGController::class, 'createManualSchedule'])->middleware("access:create_manual_schedule");
        Route::put('/pkg/update-single-schedule/{id_tr_pkg}', [\App\Http\Controllers\PKGController::class, 'updateSingleSchedule'])->middleware("access:update_single_schedule");
        Route::get('/pkg/get-guru', [\App\Http\Controllers\PKGController::class, 'getGuru'])->middleware("access:get_guru");

        // Route::get('/pkg/available-evaluators/{nip_karyawan}', [\App\Http\Controllers\PKGController::class, 'availableEvaluators'])->middleware('access:pkg_schedule');
        // Route::post('/pkg/randomize', [\App\Http\Controllers\PKGController::class, 'randomize'])->middleware('access:pkg_schedule');
        // Route::post('/pkg/schedule', [\App\Http\Controllers\PKGController::class, 'saveSchedule'])->middleware('access:pkg_schedule');
        // Route::put('/pkg/schedule/update-evaluator/{nip_karyawan}', [\App\Http\Controllers\PKGController::class, 'updateScheduleEvaluator'])->middleware('access:pkg_schedule');

        // Validasi PKG — Kepala Sekolah - Harus di atas route /pkg/{id_tr_pkg} agar tidak tertangkap wildcard.
        Route::get('/pkg/validasi', [\App\Http\Controllers\PKGController::class, 'validasiIndex'])->middleware('access:pkg_sign');
        Route::get('/pkg/validasi/result/{nip_karyawan}', [\App\Http\Controllers\PKGController::class, 'result'])->middleware('access:pkg_sign');
        Route::put('/pkg/validasi/sign/{id_tr_pkg}', [\App\Http\Controllers\PKGController::class, 'validasiSign'])->middleware('access:pkg_sign');
        Route::put('/pkg/validasi/reject/{id_tr_pkg}', [\App\Http\Controllers\PKGController::class, 'validasiReject'])->middleware('access:pkg_sign');

        // Route wildcard — harus di bawah semua route spesifik
        Route::get('/pkg', [\App\Http\Controllers\PKGController::class, 'index'])->middleware('access:pkg_read');
        Route::post('/pkg/create', [\App\Http\Controllers\PKGController::class, 'store'])->middleware('access:pkg_create');
        Route::put('/pkg/update/{id_tr_pkg}', [\App\Http\Controllers\PKGController::class, 'update'])->middleware('access:pkg_update');
        Route::post('/pkg/sign/{id_tr_pkg}', [\App\Http\Controllers\PKGController::class, 'sign'])->middleware('access:pkg_sign');
        Route::get('/pkg/{id_tr_pkg}', [\App\Http\Controllers\PKGController::class, 'show'])->middleware('access:pkg_read');

        // Presensi Karyawan endpoints
        Route::get('/presensi-karyawan', [\App\Http\Controllers\PresensiKaryawanController::class, 'index'])->middleware('access:presensi_karyawan_read');
        Route::get('/presensi-karyawan/grouped', [\App\Http\Controllers\PresensiKaryawanController::class, 'getGroupedList'])->middleware('access:presensi_karyawan_read');
        Route::get('/presensi-karyawan/by-nip/{nip_karyawan}', [\App\Http\Controllers\PresensiKaryawanController::class, 'getByNip'])->middleware('access:presensi_karyawan_read');
        Route::get('/presensi-karyawan/saya', [\App\Http\Controllers\PresensiKaryawanController::class, 'indexSaya'])->middleware('access:presensi_karyawan_saya');
        Route::get('/presensi-karyawan/daftar', [\App\Http\Controllers\PresensiKaryawanController::class, 'getKaryawanList'])->middleware('access:presensi_karyawan_read');
        Route::get('/presensi-karyawan/{id}', [\App\Http\Controllers\PresensiKaryawanController::class, 'show'])->middleware('access:presensi_karyawan_read');
        Route::post('/presensi-karyawan/create', [\App\Http\Controllers\PresensiKaryawanController::class, 'store'])->middleware('access:presensi_karyawan_create');
        Route::put('/presensi-karyawan/update/{id}', [\App\Http\Controllers\PresensiKaryawanController::class, 'update'])->middleware('access:presensi_karyawan_update');
        Route::put('/presensi-karyawan/validate/{id}', [\App\Http\Controllers\PresensiKaryawanController::class, 'validatePresensi'])->middleware('access:presensi_karyawan_validasi');
        Route::put('/presensi-karyawan/reject/{id}', [\App\Http\Controllers\PresensiKaryawanController::class, 'rejectPresensi'])->middleware('access:presensi_karyawan_reject');
        Route::delete('/presensi-karyawan/{id}', [\App\Http\Controllers\PresensiKaryawanController::class, 'destroy'])->middleware('access:presensi_karyawan_delete');

        // Presensi Guru endpoints
        Route::get('/presensi-guru', [\App\Http\Controllers\PresensiGuruController::class, 'index'])->middleware('access:presensi_guru_read');
        Route::get('/presensi-guru/saya', [\App\Http\Controllers\PresensiGuruController::class, 'indexSaya'])->middleware('access:presensi_guru_saya');
        Route::get('/presensi-guru/grouped', [\App\Http\Controllers\PresensiGuruController::class, 'getGroupedList'])->middleware('access:presensi_guru_read');
        Route::get('/presensi-guru/by-nip/{nip}', [\App\Http\Controllers\PresensiGuruController::class, 'getByNip'])->middleware('access:presensi_guru_read');
        Route::get('/presensi-guru/daftar', [\App\Http\Controllers\PresensiGuruController::class, 'getGuruList'])->middleware('access:presensi_guru_read');
        Route::post('/presensi-guru/create', [\App\Http\Controllers\PresensiGuruController::class, 'store'])->middleware('access:presensi_guru_create');
        Route::get('/presensi-guru/{id}', [\App\Http\Controllers\PresensiGuruController::class, 'show'])->middleware('access:presensi_guru_read');
        Route::put('/presensi-guru/update/{id}', [\App\Http\Controllers\PresensiGuruController::class, 'update'])->middleware('access:presensi_guru_update');
        Route::put('/presensi-guru/validate/{id}', [\App\Http\Controllers\PresensiGuruController::class, 'validatePresensi'])->middleware('access:presensi_guru_validasi');
        Route::put('/presensi-guru/reject/{id}', [\App\Http\Controllers\PresensiGuruController::class, 'rejectPresensi'])->middleware('access:presensi_guru_reject');
        Route::delete('/presensi-guru/{id}', [\App\Http\Controllers\PresensiGuruController::class, 'destroy'])->middleware('access:presensi_guru_delete');

        // Legacy Presensi endpoints (kept for backward compatibility)
        Route::post('/presensi/karyawan', [\App\Http\Controllers\PresensiController::class, 'presensiKaryawan'])->middleware('access:presensi_siswa_create');
        Route::get('/presensi/karyawan', [\App\Http\Controllers\PresensiController::class, 'index'])->middleware('access:presensi_siswa_read');
        Route::get('/presensi/guru', [\App\Http\Controllers\PresensiController::class, 'presensiGuru'])->middleware('access:presensi_siswa_read');

        // Bukti Pelatihan endpoints
        Route::get('/bukti-pelatihan', [\App\Http\Controllers\BuktiPelatihanController::class, 'index'])->middleware('access:bukti_pelatihan_read');
        Route::get('/bukti-pelatihan/{id_tr_bukti_pelatihan}', [\App\Http\Controllers\BuktiPelatihanController::class, 'show'])->middleware('access:bukti_pelatihan_read');
        Route::get('/bukti-pelatihan/{id_tr_bukti_pelatihan}/file', [\App\Http\Controllers\BuktiPelatihanController::class, 'file'])->middleware('access:bukti_pelatihan_read');
        Route::post('/bukti-pelatihan/create', [\App\Http\Controllers\BuktiPelatihanController::class, 'store'])->middleware('access:bukti_pelatihan_create');
        Route::put('/bukti-pelatihan/update/{id_tr_bukti_pelatihan}', [\App\Http\Controllers\BuktiPelatihanController::class, 'update'])->middleware('access:bukti_pelatihan_update');
        Route::delete('/bukti-pelatihan/{id_tr_bukti_pelatihan}', [\App\Http\Controllers\BuktiPelatihanController::class, 'destroy'])->middleware('access:bukti_pelatihan_delete');
        Route::post('/bukti-pelatihan/review/{id_tr_bukti_pelatihan}', [\App\Http\Controllers\BuktiPelatihanController::class, 'review'])->middleware('access:bukti_pelatihan_review');

        // Bukti Prestasi endpoints
        Route::get('/bukti-prestasi', [\App\Http\Controllers\BuktiPrestasiController::class, 'index'])->middleware('access:bukti_prestasi_read');
        Route::get('/bukti-prestasi/{id_tr_bukti_prestasi}', [\App\Http\Controllers\BuktiPrestasiController::class, 'show'])->middleware('access:bukti_prestasi_read');
        Route::get('/bukti-prestasi/{id_tr_bukti_prestasi}/file', [\App\Http\Controllers\BuktiPrestasiController::class, 'file'])->middleware('access:bukti_prestasi_read');
        Route::post('/bukti-prestasi/create', [\App\Http\Controllers\BuktiPrestasiController::class, 'store'])->middleware('access:bukti_prestasi_create');
        Route::put('/bukti-prestasi/update/{id_tr_bukti_prestasi}', [\App\Http\Controllers\BuktiPrestasiController::class, 'update'])->middleware('access:bukti_prestasi_update');
        Route::delete('/bukti-prestasi/{id_tr_bukti_prestasi}', [\App\Http\Controllers\BuktiPrestasiController::class, 'destroy'])->middleware('access:bukti_prestasi_delete');
        Route::post('/bukti-prestasi/review/{id_tr_bukti_prestasi}', [\App\Http\Controllers\BuktiPrestasiController::class, 'review'])->middleware('access:bukti_prestasi_review');

        // Dokumen download by document id (pelatihan / prestasi)
        Route::get('/dokumen/pelatihan/{id_dok_prestasi_pelatihan}/file', [DokumenPrestasiPelatihanController::class, 'download'])->middleware('access:bukti_pelatihan_read');
        Route::get('/dokumen/prestasi/{id_dok_prestasi_pelatihan}/file', [DokumenPrestasiPelatihanController::class, 'download'])->middleware('access:bukti_prestasi_read');

        // Master: Evaluasi Mandiri
        Route::get('/mst-evaluasi-mandiri', [\App\Http\Controllers\MstEvaluasiMandiriController::class, 'index'])->middleware('access:mst_evaluasi_mandiri_read,evaluasi_mandiri_read,evaluasi_mandiri_create');
        Route::get('/mst-evaluasi-mandiri/{id_mst_evaluasi_mandiri}', [\App\Http\Controllers\MstEvaluasiMandiriController::class, 'show'])->middleware('access:mst_evaluasi_mandiri_read');
        Route::post('/mst-evaluasi-mandiri/create', [\App\Http\Controllers\MstEvaluasiMandiriController::class, 'store'])->middleware('access:mst_evaluasi_mandiri_create');
        Route::put('/mst-evaluasi-mandiri/update/{id_mst_evaluasi_mandiri}', [\App\Http\Controllers\MstEvaluasiMandiriController::class, 'update'])->middleware('access:mst_evaluasi_mandiri_update');
        Route::delete('/mst-evaluasi-mandiri/{id_mst_evaluasi_mandiri}', [\App\Http\Controllers\MstEvaluasiMandiriController::class, 'destroy'])->middleware('access:mst_evaluasi_mandiri_delete');

        // Master: PKG
        Route::get('/mst-pkg', [\App\Http\Controllers\Kurikulum\MstPkgController::class, 'index'])->middleware('access:mst_pkg_read');
        Route::get('/mst-pkg/{id_mst_pkg}', [\App\Http\Controllers\Kurikulum\MstPkgController::class, 'show'])->middleware('access:mst_pkg_read');
        Route::post('/mst-pkg/create', [\App\Http\Controllers\Kurikulum\MstPkgController::class, 'store'])->middleware('access:mst_pkg_create');
        Route::put('/mst-pkg/update/{id_mst_pkg}', [\App\Http\Controllers\Kurikulum\MstPkgController::class, 'update'])->middleware('access:mst_pkg_update');
        Route::delete('/mst-pkg/{id_mst_pkg}', [\App\Http\Controllers\Kurikulum\MstPkgController::class, 'destroy'])->middleware('access:mst_pkg_delete');



        Route::get('/my-log/', [\App\Http\Controllers\LogController::class, 'myLog'])->middleware('access:my_log_read');
        Route::get('/log/', [\App\Http\Controllers\LogController::class, 'index'])->middleware('access:log_read');
        Route::get('/log/{id_access_log}', [\App\Http\Controllers\LogController::class, 'show'])->middleware('access:log_read');
        Route::get('/all-log', [\App\Http\Controllers\LogController::class, 'allLog'])->middleware('access:all_log_read');

        Route::get('/dokumen/karyawan', [\App\Http\Controllers\DokumenKaryawanController::class, 'index'])->middleware('access:dokumen_karyawan_read');
        Route::post('/dokumen/karyawan', [\App\Http\Controllers\DokumenKaryawanController::class, 'store'])->middleware('access:dokumen_karyawan_create');
        Route::delete('/dokumen/karyawan/{id_dokumen_karyawan}', [\App\Http\Controllers\DokumenKaryawanController::class, 'destroy'])->middleware('access:dokumen_karyawan_delete');
        Route::get('/dokumen/karyawan/download/{id_dokumen_karyawan}', [DokumenKaryawanController::class, 'download'])->middleware('access:dokumen_karyawan_download');

        Route::post('/tanda-tangan', [\App\Http\Controllers\TandaTanganController::class, 'store']);
        Route::get('/tanda-tangan/{nip_karyawan}', [\App\Http\Controllers\TandaTanganController::class, 'show']);
        Route::delete('/tanda-tangan/{nip_karyawan}', [\App\Http\Controllers\TandaTanganController::class, 'destroy']);

        // Perijinan
        Route::get('/presensi/ijin', [\App\Http\Controllers\IjinController::class, 'index'])->middleware('access:ijin_karyawan_read,ijin_guru_read');
        Route::get('/presensi/ijin/saya', [\App\Http\Controllers\IjinController::class, 'ijinSaya'])->middleware('access:ijin_saya_read');
        Route::get('/presensi/ijin/{id_tr_ijin_cuti}/download', [\App\Http\Controllers\IjinController::class, 'download']);

        // Izin Guru
        Route::post('/presensi/ijin/guru/create', [\App\Http\Controllers\IjinController::class, 'storeGuru'])->middleware('access:ijin_guru_create');
        Route::put('/presensi/ijin/guru/update/{id_tr_ijin_cuti}', [\App\Http\Controllers\IjinController::class, 'updateGuru'])->middleware('access:ijin_guru_update');
        Route::delete('/presensi/ijin/guru/delete/{id_tr_ijin_cuti}', [\App\Http\Controllers\IjinController::class, 'destroyGuru'])->middleware('access:ijin_guru_delete');
        Route::post('/presensi/ijin/guru/review/{id_tr_ijin_cuti}', [\App\Http\Controllers\IjinController::class, 'reviewGuru'])->middleware('access:ijin_guru_review');

        // Izin Karyawan
        Route::post('/presensi/ijin/karyawan/create', [\App\Http\Controllers\IjinController::class, 'storeKaryawan'])->middleware('access:ijin_karyawan_create');
        Route::put('/presensi/ijin/karyawan/update/{id_tr_ijin_cuti}', [\App\Http\Controllers\IjinController::class, 'updateKaryawan'])->middleware('access:ijin_karyawan_update');
        Route::delete('/presensi/ijin/karyawan/delete/{id_tr_ijin_cuti}', [\App\Http\Controllers\IjinController::class, 'destroyKaryawan'])->middleware('access:ijin_karyawan_delete');
        Route::post('/presensi/ijin/karyawan/review/{id_tr_ijin_cuti}', [\App\Http\Controllers\IjinController::class, 'reviewKaryawan'])->middleware('access:ijin_karyawan_review');

        // Jurnal Guru
        Route::get('/lesson-plan', [\App\Http\Controllers\LessonPlanController::class, 'index']);
        Route::get('/jurnal-guru', [\App\Http\Controllers\JurnalGuruController::class, 'index'])->middleware('access:jurnal_guru_read');
        Route::post('/jurnal-guru/create', [\App\Http\Controllers\JurnalGuruController::class, 'store'])->middleware('access:jurnal_guru_create');
        Route::get('/jurnal-guru/{id_jurnal_guru}', [\App\Http\Controllers\JurnalGuruController::class, 'show'])->middleware('access:jurnal_guru_read');
        Route::put('/jurnal-guru/update/{id_jurnal_guru}', [\App\Http\Controllers\JurnalGuruController::class, 'update'])->middleware('access:jurnal_guru_update');
        Route::delete('/jurnal-guru/{id_jurnal_guru}', [\App\Http\Controllers\JurnalGuruController::class, 'destroy'])->middleware('access:jurnal_guru_delete');
        Route::get('/jurnal-guru/export/{id_jurnal_guru}', [\App\Http\Controllers\FileExportController::class, 'jurnalGuruExport'])->middleware('access:export_jurnal_guru');
        Route::put('/jurnal-guru/validate/{id_jurnal_guru}', [\App\Http\Controllers\JurnalGuruController::class, 'validateJurnal'])->middleware('access:jurnal_guru_validate');
        Route::put('/jurnal-guru/reject/{id_jurnal_guru}', [\App\Http\Controllers\JurnalGuruController::class, 'rejectJurnal'])->middleware('access:jurnal_guru_reject');
        Route::put('/jurnal-guru/sign/{id_jurnal_guru}', [\App\Http\Controllers\JurnalGuruController::class, 'signJurnal'])->middleware('access:jurnal_guru_sign');

        // Jurnal Karyawan
        Route::get('/dashboard/statistik', [\App\Http\Controllers\DashboardController::class, 'statistikSummary'])->middleware('access:dashboard_statistik_read');
        Route::get('/dashboard/pengembangan', [\App\Http\Controllers\DashboardController::class, 'pengembanganSummary'])->middleware('access:dashboard_pengembangan_read');
        Route::get('/dashboard/summary', [\App\Http\Controllers\DashboardController::class, 'summary']);
        Route::get('/dashboard/charts', [\App\Http\Controllers\DashboardController::class, 'charts']);

    });
});
