<?php

use App\Http\Controllers\Kesiswaan\CalonSiswaAuthController;
use App\Http\Controllers\Kesiswaan\DashboardAlumniController;
use App\Http\Controllers\Kesiswaan\DashboardPPDBController;
use App\Http\Controllers\Kesiswaan\DataCalonSiswaController;
use App\Http\Controllers\Kesiswaan\GuruBkDashboardController;
use App\Http\Controllers\Kesiswaan\GuruBkPelanggaranSiswaController;
use App\Http\Controllers\Kesiswaan\GuruBkPrestasiSiswaController;
use App\Http\Controllers\Kesiswaan\GuruBkSuratPeringatanSiswaController;
use App\Http\Controllers\Kesiswaan\JadwalWawancaraController;
use App\Http\Controllers\Kesiswaan\JalurPendaftaranController;
use App\Http\Controllers\Kesiswaan\KategoriPelanggaranController;
use App\Http\Controllers\Kesiswaan\KategoriPrestasiController;
use App\Http\Controllers\Kesiswaan\ManajemenAlumniController;
use App\Http\Controllers\Kesiswaan\ManajemenCalonSiswaController;
use App\Http\Controllers\Kesiswaan\PendaftaranCalonSiswaController;
use App\Http\Controllers\Kesiswaan\ProgramKeahlianController;
use App\Http\Controllers\Kesiswaan\ReferensiPelanggaranController;
use App\Http\Controllers\Kesiswaan\ReferensiPrestasiController;
use App\Http\Controllers\Kesiswaan\SiswaAuthController;
use App\Http\Controllers\Kesiswaan\SiswaJadwalController;
use App\Http\Controllers\Kesiswaan\SiswaPrestasiPelanggaranController;
use App\Http\Controllers\Kesiswaan\SiswaProfilController;
use App\Http\Controllers\Kesiswaan\TahunAjaranController;
use App\Http\Controllers\Kesiswaan\TracerAlumniController;
use App\Http\Controllers\Kesiswaan\WawancaraController;
use App\Http\Controllers\Kesiswaan\WilayahController;
use App\Http\Controllers\Kurikulum\MitraPklController;
use App\Http\Controllers\Kurikulum\PklSiswaController;
use App\Http\Controllers\Kurikulum\PresensiSiswaController;
use Illuminate\Support\Facades\Route;

Route::post('/siswa/login', [SiswaAuthController::class, 'login']);
Route::post('/siswa/lupa-password', [SiswaAuthController::class, 'forgotPassword']);
Route::post('/calon-siswa/register', [CalonSiswaAuthController::class, 'register']);
Route::post('/calon-siswa/login', [CalonSiswaAuthController::class, 'login']);
Route::post('/calon-siswa/lupa-password', [CalonSiswaAuthController::class, 'forgotPassword']);

Route::middleware(['auth:sanctum', 'check.kesiswaan:siswa'])->prefix('siswa')->group(function () {
    Route::get('/me', [SiswaAuthController::class, 'me']);
    Route::post('/logout', [SiswaAuthController::class, 'logout']);
    Route::post('/ganti-password', [SiswaAuthController::class, 'changePassword']);
    Route::get('/profil', [SiswaProfilController::class, 'show']);
    Route::get('/profil/pas-foto/preview', [SiswaProfilController::class, 'previewPasFoto']);
    Route::get('/profil/kartu-pelajar', [SiswaProfilController::class, 'downloadKartuPelajar']);
    Route::get('/poin-prestasi', [SiswaPrestasiPelanggaranController::class, 'prestasi']);
    Route::get('/poin-prestasi/{id}', [SiswaPrestasiPelanggaranController::class, 'detailPrestasi']);
    Route::get('/poin-pelanggaran', [SiswaPrestasiPelanggaranController::class, 'pelanggaran']);
    Route::get('/poin-pelanggaran/{id}', [SiswaPrestasiPelanggaranController::class, 'detailPelanggaran']);
    Route::get('/jadwal-pelajaran', [SiswaJadwalController::class, 'index']);

    Route::get('/mitra-pkl', [MitraPklController::class, 'index']);
    Route::get('/mitra-pkl/search', [MitraPklController::class, 'search']);
    Route::get('/mitra-pkl/show/{mitraPKL}', [MitraPklController::class, 'show']);
    Route::post('/mitra-pkl/submitPengajuan', [MitraPklController::class, 'submit']);
    Route::get('/mitra-pkl/statusPengajuan', [MitraPklController::class, 'status']);
    Route::patch('/mitra-pkl/updatePengajuan/{mitraPKL}', [MitraPklController::class, 'updateSubmission']);
    Route::patch('/mitra-pkl/cancelPengajuan/{mitraPKL}', [MitraPklController::class, 'cancel']);

    // Pendaftaran & Pengajuan PKL Siswa
    Route::prefix('pengajuan-siswa-pkl')->group(function () {
        Route::get('/me', [PklSiswaController::class, 'mySubmission']);
        Route::get('/laporan/me', [PklSiswaController::class, 'mySubmission']);
        Route::post('/submit', [PklSiswaController::class, 'submitBySiswa']);
        Route::patch('/update/{pklSiswa}', [PklSiswaController::class, 'updateBySiswa']);
        Route::delete('/delete/{pklSiswa}', [PklSiswaController::class, 'destroyBySiswa']);
        Route::post('/laporan/submit', [PklSiswaController::class, 'submitLaporanBySiswa']);
        Route::patch('/laporan/update/{pklSiswa}', [PklSiswaController::class, 'updateLaporanBySiswa']);
        Route::get('/laporan/export', [PklSiswaController::class, 'exportFormatPenilaian'])->middleware('throttle:10,1');
    });

    Route::prefix('presensi-siswa')->group(function () {
        Route::get('/siswa/rekap', [PresensiSiswaController::class, 'rekapPresensiGlobal']);
        Route::get('/siswa/detail-mapel', [PresensiSiswaController::class, 'detailKehadiranPerMapel']);
    });

    // Lesson Plan Siswa
    Route::prefix('lesson-plan')->group(function () {
        Route::get('/', [\App\Http\Controllers\Kurikulum\TrLessonPlanController::class, 'indexSiswa']);
        Route::get('/export-rekap', [\App\Http\Controllers\Kurikulum\TrLessonPlanController::class, 'exportRekapSiswa'])->middleware('throttle:10,1');
        Route::get('/show/{lessonPlan}', [\App\Http\Controllers\Kurikulum\TrLessonPlanController::class, 'showSiswa']);
    });
});

Route::middleware(['auth:sanctum', 'check.kesiswaan:alumni'])->prefix('alumni')->group(function () {
    Route::get('/me', [SiswaAuthController::class, 'me']);
    Route::post('/logout', [SiswaAuthController::class, 'logout']);
    Route::post('/ganti-password', [SiswaAuthController::class, 'changePassword']);
    Route::get('/profil', [SiswaProfilController::class, 'show']);
    Route::get('/profil/pas-foto/preview', [SiswaProfilController::class, 'previewPasFoto']);
    Route::get('/tracer', [TracerAlumniController::class, 'show']);
    Route::post('/tracer', [TracerAlumniController::class, 'store']);
    Route::patch('/tracer', [TracerAlumniController::class, 'update']);
});

Route::middleware(['auth:sanctum', 'check.kesiswaan:calon-siswa'])->prefix('calon-siswa')->group(function () {
    Route::get('/me', [CalonSiswaAuthController::class, 'me']);
    Route::post('/logout', [CalonSiswaAuthController::class, 'logout']);
    Route::post('/ganti-password', [CalonSiswaAuthController::class, 'changePassword']);
    Route::get('/jadwal-wawancara', [PendaftaranCalonSiswaController::class, 'jadwalWawancara']);
    Route::get('/pendaftaran', [PendaftaranCalonSiswaController::class, 'show']);
    Route::get('/pendaftaran/jalur-pendaftaran', [PendaftaranCalonSiswaController::class, 'jalurPendaftaran']);
    Route::get('/pendaftaran/program-keahlian', [PendaftaranCalonSiswaController::class, 'programKeahlian']);
    Route::get('/wilayah/provinsi', [WilayahController::class, 'provinsi']);
    Route::get('/wilayah/kota-kab', [WilayahController::class, 'kotaKab']);
    Route::get('/wilayah/kecamatan', [WilayahController::class, 'kecamatan']);
    Route::get('/wilayah/kelurahan', [WilayahController::class, 'kelurahan']);
    Route::post('/pendaftaran', [PendaftaranCalonSiswaController::class, 'store']);
    Route::post('/pendaftaran/draft', [PendaftaranCalonSiswaController::class, 'storeDraft']);
    Route::post('/pendaftaran/submit', [PendaftaranCalonSiswaController::class, 'submit']);
    Route::post('/pendaftaran/bukti-bayar', [PendaftaranCalonSiswaController::class, 'uploadBuktiBayar']);
    Route::get('/pendaftaran/bukti-bayar/preview', [PendaftaranCalonSiswaController::class, 'previewBuktiBayar']);
    Route::get('/pendaftaran/dokumen/{dokumenId}/preview', [PendaftaranCalonSiswaController::class, 'previewDokumen']);
});

Route::middleware(['auth:sanctum', 'role.selected'])->group(function () {
    Route::get('/dashboard-kesiswaan', [GuruBkDashboardController::class, 'index'])->middleware('access:dashboard_guru_bk_read');

    Route::get('/kategori-prestasi', [KategoriPrestasiController::class, 'index'])->middleware('access:kategori_prestasi_read');
    Route::post('/kategori-prestasi', [KategoriPrestasiController::class, 'store'])->middleware('access:kategori_prestasi_create');
    Route::get('/kategori-prestasi/{id}', [KategoriPrestasiController::class, 'show'])->middleware('access:kategori_prestasi_read');
    Route::patch('/kategori-prestasi/{id}', [KategoriPrestasiController::class, 'update'])->middleware('access:kategori_prestasi_update');
    Route::delete('/kategori-prestasi/{id}', [KategoriPrestasiController::class, 'destroy'])->middleware('access:kategori_prestasi_delete');

    Route::get('/referensi-prestasi', [ReferensiPrestasiController::class, 'index'])->middleware('access:referensi_prestasi_read');
    Route::post('/referensi-prestasi', [ReferensiPrestasiController::class, 'store'])->middleware('access:referensi_prestasi_create');
    Route::get('/referensi-prestasi/{id}', [ReferensiPrestasiController::class, 'show'])->middleware('access:referensi_prestasi_read');
    Route::patch('/referensi-prestasi/{id}', [ReferensiPrestasiController::class, 'update'])->middleware('access:referensi_prestasi_update');
    Route::delete('/referensi-prestasi/{id}', [ReferensiPrestasiController::class, 'destroy'])->middleware('access:referensi_prestasi_delete');

    Route::get('/kategori-pelanggaran', [KategoriPelanggaranController::class, 'index'])->middleware('access:kategori_pelanggaran_read');
    Route::post('/kategori-pelanggaran', [KategoriPelanggaranController::class, 'store'])->middleware('access:kategori_pelanggaran_create');
    Route::get('/kategori-pelanggaran/{id}', [KategoriPelanggaranController::class, 'show'])->middleware('access:kategori_pelanggaran_read');
    Route::patch('/kategori-pelanggaran/{id}', [KategoriPelanggaranController::class, 'update'])->middleware('access:kategori_pelanggaran_update');
    Route::delete('/kategori-pelanggaran/{id}', [KategoriPelanggaranController::class, 'destroy'])->middleware('access:kategori_pelanggaran_delete');

    Route::get('/referensi-pelanggaran', [ReferensiPelanggaranController::class, 'index'])->middleware('access:referensi_pelanggaran_read');
    Route::post('/referensi-pelanggaran', [ReferensiPelanggaranController::class, 'store'])->middleware('access:referensi_pelanggaran_create');
    Route::get('/referensi-pelanggaran/{id}', [ReferensiPelanggaranController::class, 'show'])->middleware('access:referensi_pelanggaran_read');
    Route::patch('/referensi-pelanggaran/{id}', [ReferensiPelanggaranController::class, 'update'])->middleware('access:referensi_pelanggaran_update');
    Route::delete('/referensi-pelanggaran/{id}', [ReferensiPelanggaranController::class, 'destroy'])->middleware('access:referensi_pelanggaran_delete');

    Route::get('/prestasi-siswa', [GuruBkPrestasiSiswaController::class, 'index'])->middleware('access:prestasi_siswa_read');
    Route::get('/prestasi-siswa/lookup-siswa', [GuruBkPrestasiSiswaController::class, 'lookupSiswa'])->middleware('access:prestasi_siswa_read');
    Route::post('/prestasi-siswa', [GuruBkPrestasiSiswaController::class, 'store'])->middleware('access:prestasi_siswa_create');
    Route::get('/prestasi-siswa/{id}', [GuruBkPrestasiSiswaController::class, 'show'])->middleware('access:prestasi_siswa_read');
    Route::delete('/prestasi-siswa/{id}', [GuruBkPrestasiSiswaController::class, 'destroy'])->middleware('access:prestasi_siswa_delete');

    Route::get('/pelanggaran-siswa', [GuruBkPelanggaranSiswaController::class, 'index'])->middleware('access:pelanggaran_siswa_read');
    Route::get('/pelanggaran-siswa/lookup-siswa', [GuruBkPelanggaranSiswaController::class, 'lookupSiswa'])->middleware('access:pelanggaran_siswa_read');
    Route::post('/pelanggaran-siswa', [GuruBkPelanggaranSiswaController::class, 'store'])->middleware('access:pelanggaran_siswa_create');
    Route::get('/pelanggaran-siswa/{id}', [GuruBkPelanggaranSiswaController::class, 'show'])->middleware('access:pelanggaran_siswa_read');
    Route::get('/pelanggaran-siswa/{id}/surat-peringatan-pdf', [GuruBkPelanggaranSiswaController::class, 'exportSuratPeringatanPdf'])->middleware('access:surat_peringatan_siswa_export');
    Route::delete('/pelanggaran-siswa/{id}', [GuruBkPelanggaranSiswaController::class, 'destroy'])->middleware('access:pelanggaran_siswa_delete');

    Route::get('/rekomendasi-pulang', [GuruBkPelanggaranSiswaController::class, 'rekomendasiPulang'])->middleware('access:rekomendasi_pulang_read');
    Route::get('/notifikasi-rekomendasi-pulang', [GuruBkPelanggaranSiswaController::class, 'notifikasiRekomendasiPulang'])->middleware('access:notifikasi_rekomendasi_pulang_read');

    Route::get('/rekap-poin-siswa', [GuruBkPelanggaranSiswaController::class, 'rekapPoin'])->middleware('access:rekap_poin_siswa_read');
    Route::get('/rekap-poin-siswa/export-pdf', [GuruBkPelanggaranSiswaController::class, 'exportRekapPoinPdf'])->middleware('access:rekap_poin_siswa_export');

    Route::get('/surat-peringatan-siswa', [GuruBkSuratPeringatanSiswaController::class, 'index'])->middleware('access:surat_peringatan_siswa_read');
    Route::get('/surat-peringatan-siswa/nomor-surat-berikutnya', [GuruBkSuratPeringatanSiswaController::class, 'nextNomorSurat'])->middleware('access:surat_peringatan_siswa_read');
    Route::post('/surat-peringatan-siswa', [GuruBkSuratPeringatanSiswaController::class, 'store'])->middleware('access:surat_peringatan_siswa_create');
    Route::get('/surat-peringatan-siswa/{id}', [GuruBkSuratPeringatanSiswaController::class, 'show'])->middleware('access:surat_peringatan_siswa_read');
    Route::patch('/surat-peringatan-siswa/{id}', [GuruBkSuratPeringatanSiswaController::class, 'update'])->middleware('access:surat_peringatan_siswa_update');
    Route::delete('/surat-peringatan-siswa/{id}', [GuruBkSuratPeringatanSiswaController::class, 'destroy'])->middleware('access:surat_peringatan_siswa_delete');

    Route::get('/dashboard-ppdb', [DashboardPPDBController::class, 'index'])->middleware('access:dashboard_ppdb_read');
    Route::get('/dashboard-ppdb/tahun-ajaran', [DashboardPPDBController::class, 'listTahunAjaran'])->middleware('access:dashboard_ppdb_read');
    Route::get('/dashboard-ppdb/summary', [DashboardPPDBController::class, 'summary'])->middleware('access:dashboard_ppdb_read');
    Route::get('/dashboard-ppdb/status-penerimaan', [DashboardPPDBController::class, 'statusPenerimaan'])->middleware('access:dashboard_ppdb_read');
    Route::get('/dashboard-ppdb/per-jurusan', [DashboardPPDBController::class, 'perJurusan'])->middleware('access:dashboard_ppdb_read');
    Route::get('/dashboard-ppdb/tren-bulanan', [DashboardPPDBController::class, 'trenBulanan'])->middleware('access:dashboard_ppdb_read');
    Route::get('/dashboard-ppdb/per-jalur', [DashboardPPDBController::class, 'perJalur'])->middleware('access:dashboard_ppdb_read');
    Route::get('/dashboard-ppdb/asal-sekolah', [DashboardPPDBController::class, 'asalSekolah'])->middleware('access:dashboard_ppdb_read');
    Route::get('/dashboard-ppdb/sebaran-gender', [DashboardPPDBController::class, 'sebaranGender'])->middleware('access:dashboard_ppdb_read');
    Route::get('/dashboard-ppdb/sebaran-agama', [DashboardPPDBController::class, 'sebaranAgama'])->middleware('access:dashboard_ppdb_read');
    Route::get('/dashboard-ppdb/rata-nilai', [DashboardPPDBController::class, 'rataRataNilai'])->middleware('access:dashboard_ppdb_read');
    Route::get('/dashboard-ppdb/calon-siswa', [DashboardPPDBController::class, 'listCalonSiswa'])->middleware('access:dashboard_ppdb_read');

    Route::get('/manajemen-calon-siswa', [ManajemenCalonSiswaController::class, 'index'])->middleware('access:penerimaan_calon_siswa_read,verifikasi_pembayaran_read,verifikasi_dokumen_read');
    Route::get('/notifikasi-pembayaran', [ManajemenCalonSiswaController::class, 'paymentNotifications'])->middleware('access:notifikasi_pembayaran_read');
    Route::get('/manajemen-calon-siswa/{id}/dokumen', [ManajemenCalonSiswaController::class, 'showDokumen'])->middleware('access:penerimaan_calon_siswa_read,verifikasi_pembayaran_read,verifikasi_dokumen_read');
    Route::get('/manajemen-calon-siswa/{id}/preview-pembayaran', [ManajemenCalonSiswaController::class, 'previewPembayaran'])->middleware('access:penerimaan_calon_siswa_read,verifikasi_pembayaran_read');
    Route::get('/manajemen-calon-siswa/dokumen/{dokumenId}/preview', [ManajemenCalonSiswaController::class, 'previewDokumen'])->middleware('access:penerimaan_calon_siswa_read,verifikasi_dokumen_read');
    Route::patch('/manajemen-calon-siswa/{id}/verifikasi-dokumen', [ManajemenCalonSiswaController::class, 'verifyDokumen'])->middleware('access:verifikasi_dokumen_update');
    Route::patch('/manajemen-calon-siswa/{id}/verifikasi-pembayaran', [ManajemenCalonSiswaController::class, 'verifyPembayaran'])->middleware('access:verifikasi_pembayaran_update');
    Route::patch('/manajemen-calon-siswa/{id}/accept', [ManajemenCalonSiswaController::class, 'accept'])->middleware('access:penerimaan_calon_siswa_update');
    Route::patch('/manajemen-calon-siswa/{id}/reject', [ManajemenCalonSiswaController::class, 'reject'])->middleware('access:penerimaan_calon_siswa_update');
    Route::patch('/manajemen-calon-siswa/bulk-accept', [ManajemenCalonSiswaController::class, 'bulkAccept'])->middleware('access:penerimaan_calon_siswa_update');
    Route::post('/manajemen-calon-siswa/publish-pengumuman', [ManajemenCalonSiswaController::class, 'publishPengumuman'])->middleware('access:penerimaan_calon_siswa_create');
    Route::get('/manajemen-calon-siswa/export-accepted-pdf', [ManajemenCalonSiswaController::class, 'exportAcceptedPdf'])->middleware('access:penerimaan_calon_siswa_export');

    Route::get('/data-calon-siswa', [DataCalonSiswaController::class, 'index'])->middleware('access:data_calon_siswa_read');
    Route::post('/data-calon-siswa', [DataCalonSiswaController::class, 'store'])->middleware('access:data_calon_siswa_create');
    Route::get('/data-calon-siswa/program-keahlian', [ProgramKeahlianController::class, 'index'])->middleware('access:data_calon_siswa_read');
    Route::get('/data-calon-siswa/wilayah/provinsi', [WilayahController::class, 'provinsi'])->middleware('access:data_calon_siswa_read');
    Route::get('/data-calon-siswa/wilayah/kota-kab', [WilayahController::class, 'kotaKab'])->middleware('access:data_calon_siswa_read');
    Route::get('/data-calon-siswa/wilayah/kecamatan', [WilayahController::class, 'kecamatan'])->middleware('access:data_calon_siswa_read');
    Route::get('/data-calon-siswa/wilayah/kelurahan', [WilayahController::class, 'kelurahan'])->middleware('access:data_calon_siswa_read');
    Route::get('/data-calon-siswa/pendaftaran/{id}/preview-pembayaran', [ManajemenCalonSiswaController::class, 'previewPembayaran'])->middleware('access:data_calon_siswa_read');
    Route::get('/data-calon-siswa/dokumen/{dokumenId}/preview', [ManajemenCalonSiswaController::class, 'previewDokumen'])->middleware('access:data_calon_siswa_read');
    Route::get('/data-calon-siswa/{kode}', [DataCalonSiswaController::class, 'show'])->middleware('access:data_calon_siswa_read');
    Route::patch('/data-calon-siswa/{kode}', [DataCalonSiswaController::class, 'update'])->middleware('access:data_calon_siswa_update');
    Route::delete('/data-calon-siswa/{kode}', [DataCalonSiswaController::class, 'destroy'])->middleware('access:data_calon_siswa_delete');

    Route::get('/jalur-pendaftaran', [JalurPendaftaranController::class, 'index'])->middleware('access:jalur_pendaftaran_read,jadwal_wawancara_read,data_calon_siswa_read,data_calon_siswa_create,data_calon_siswa_update');
    Route::post('/jalur-pendaftaran', [JalurPendaftaranController::class, 'store'])->middleware('access:jalur_pendaftaran_create');
    Route::get('/jalur-pendaftaran/{id}', [JalurPendaftaranController::class, 'show'])->middleware('access:jalur_pendaftaran_read,jadwal_wawancara_read');
    Route::patch('/jalur-pendaftaran/{id}', [JalurPendaftaranController::class, 'update'])->middleware('access:jalur_pendaftaran_update');
    Route::delete('/jalur-pendaftaran/{id}', [JalurPendaftaranController::class, 'destroy'])->middleware('access:jalur_pendaftaran_delete');

    Route::get('/tahun-ajaran', [TahunAjaranController::class, 'index'])->middleware('access:dashboard_ppdb_read,jadwal_wawancara_read,jalur_pendaftaran_read,jalur_pendaftaran_create,jalur_pendaftaran_update,data_calon_siswa_read,data_calon_siswa_create,data_calon_siswa_update');
    Route::get('/karyawan-ppdb', [JadwalWawancaraController::class, 'pewawancara'])->middleware('access:jadwal_wawancara_read');

    Route::get('/jadwal-wawancara', [JadwalWawancaraController::class, 'index'])->middleware('access:jadwal_wawancara_read');
    Route::get('/jadwal-wawancara/daftar', [JadwalWawancaraController::class, 'daftarJadwalWawancara'])->middleware('access:jadwal_wawancara_read');
    Route::get('/jadwal-wawancara/calon-siswa', [JadwalWawancaraController::class, 'searchCalonSiswa'])->middleware('access:jadwal_wawancara_read');
    Route::post('/jadwal-wawancara', [JadwalWawancaraController::class, 'store'])->middleware('access:jadwal_wawancara_create');
    Route::get('/jadwal-wawancara/{id}', [JadwalWawancaraController::class, 'show'])->middleware('access:jadwal_wawancara_read');
    Route::patch('/jadwal-wawancara/{id}', [JadwalWawancaraController::class, 'update'])->middleware('access:jadwal_wawancara_update');
    Route::patch('/jadwal-wawancara/{id}/hasil', [JadwalWawancaraController::class, 'inputHasil'])->middleware('access:data_calon_wawancara_update');
    Route::delete('/jadwal-wawancara/{id}', [JadwalWawancaraController::class, 'destroy'])->middleware('access:jadwal_wawancara_delete');

    Route::get('/wawancara', [WawancaraController::class, 'index'])->middleware('access:dashboard_wawancara_read,data_calon_wawancara_read');
    Route::patch('/wawancara/hasil/{idPendaftaran}', [WawancaraController::class, 'saveHasilWawancara'])->middleware('access:data_calon_wawancara_update');
    Route::post('/wawancara', [WawancaraController::class, 'store'])->middleware('access:data_calon_wawancara_create');
    Route::get('/wawancara/{id}', [WawancaraController::class, 'show'])->middleware('access:data_calon_wawancara_read');
    Route::patch('/wawancara/{id}', [WawancaraController::class, 'update'])->middleware('access:data_calon_wawancara_update');
    Route::delete('/wawancara/{id}', [WawancaraController::class, 'destroy'])->middleware('access:data_calon_wawancara_delete');

    Route::get('/dashboard-tracer', [DashboardAlumniController::class, 'index'])->middleware('access:dashboard_tracer_read');
    Route::get('/alumni', [ManajemenAlumniController::class, 'index'])->middleware('access:data_alumni_read');
    Route::get('/alumni/export-excel', [ManajemenAlumniController::class, 'exportExcel'])->middleware('access:data_alumni_export');
    Route::get('/alumni/{id}', [ManajemenAlumniController::class, 'show'])->middleware('access:data_alumni_read');
});
