<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Responses\ApiResponse;
use App\Services\DashboardStatisticService;
use App\Services\DashboardPengembanganService;

class DashboardController extends Controller
{
    private DashboardStatisticService $dashboardStatisticService;
    private DashboardPengembanganService $dashboardPengembanganService;

    public function __construct(
        DashboardStatisticService $dashboardStatisticService,
        DashboardPengembanganService $dashboardPengembanganService
    ) {
        $this->dashboardStatisticService = $dashboardStatisticService;
        $this->dashboardPengembanganService = $dashboardPengembanganService;
    }

    /**
     * Mendapatkan summary statistik dashboard.
     */
    public function statistikSummary(Request $request): JsonResponse
    {
        $request->validate([
            'tahun_ajaran' => 'nullable|string|regex:/^\d{4}\/\d{4}$/',
            'semester' => 'nullable|in:1,2'
        ]);

        try {
            $tahunAjaran = $request->input('tahun_ajaran');
            $semester = $request->input('semester');

            $data = $this->dashboardStatisticService->getSummary($tahunAjaran, $semester);

            return ApiResponse::success($data, "Statistik dashboard berhasil dimuat");
        } catch (\Exception $e) {
            return ApiResponse::error("Gagal memuat statistik dashboard: " . $e->getMessage(), 500);
        }
    }

    /**
     * Mendapatkan summary statistik pengembangan SDM (Pelatihan & Prestasi).
     */
    public function pengembanganSummary(Request $request): JsonResponse
    {
        $request->validate([
            'tahun_ajaran' => 'nullable|string|regex:/^\d{4}\/\d{4}$/',
            'semester' => 'nullable|in:1,2'
        ]);

        try {
            $tahunAjaran = $request->input('tahun_ajaran');
            $semester = $request->input('semester');

            $data = $this->dashboardPengembanganService->getSummary($tahunAjaran, $semester);
            return ApiResponse::success($data, "Statistik pengembangan SDM berhasil dimuat");
        } catch (\Exception $e) {
            return ApiResponse::error("Gagal memuat statistik pengembangan SDM: " . $e->getMessage(), 500);
        }
    }

    /**
     * Mendapatkan summary status (Total, Pending, Active, dll.) berdasarkan peran.
     */
    public function summary(Request $request): JsonResponse
    {
        try {
            $user = auth()->user();
            if (!$user) {
                return ApiResponse::error('Unauthorized', 401);
            }

            // Get active jabatan IDs
            $activeJabatanIds = $user->jabatanStr()
                ->where('ref_jabatan_str.IS_VALID_JABATAN', true)
                ->wherePivot('TGL_MULAI_JABATAN', '<=', now()->toDateString())
                ->wherePivot('TGL_SELESAI_JABATAN', '>=', now()->toDateString())
                ->pluck('ref_jabatan_str.ID_JABATAN');

            $hasMenu = function ($menuName) use ($activeJabatanIds) {
                return \App\Models\SiMenu::where('NAMA_MENU', $menuName)
                    ->where('IS_DELETE', false)
                    ->whereHas('jabatanStr', function ($query) use ($activeJabatanIds) {
                        $query->where('ref_jabatan_str.IS_VALID_JABATAN', true)
                            ->whereIn('ref_jabatan_str.ID_JABATAN', $activeJabatanIds);
                    })
                    ->exists();
            };

            // 1. Total Karyawan (Global for all)
            $totalKaryawan = \App\Models\Karyawan::where('IS_DELETE', false)->count();

            // 2. Jurnal Menunggu Validasi (Role-based)
            $pendingJurnal = 0;

            // Guru
            if ($hasMenu('jurnal_guru_validate') || $hasMenu('jurnal_guru_sign')) {
                $pendingJurnal += \DB::table('tr_jurnal_mengajar')->where('STATUS_JURNAL_MENGAJAR', 'Menunggu')->count();
            } else {
                $pendingJurnal += \DB::table('tr_jurnal_mengajar')
                    ->where('NIP_KARYAWAN', $user->NIP_KARYAWAN)
                    ->whereIn('STATUS_JURNAL_MENGAJAR', ['Menunggu', 'Ditolak'])
                    ->count();
            }

            // Karyawan / Tendik
            if ($hasMenu('jurnal_karyawan_validate') || $hasMenu('jurnal_karyawan_sign')) {
                $pendingJurnal += \DB::table('tr_jurnal_karyawan')->where('STATUS_J_KARYAWAN', 'Menunggu')->count();
            } else {
                $pendingJurnal += \DB::table('tr_jurnal_karyawan')
                    ->where('NIP_KARYAWAN', $user->NIP_KARYAWAN)
                    ->whereIn('STATUS_J_KARYAWAN', ['Menunggu', 'Ditolak'])
                    ->count();
            }

            // Jurnal Manajemen
            if ($hasMenu('jurnal_manajemen_validate') || $hasMenu('jurnal_manajemen_sign')) {
                $pendingJurnal += \DB::table('tr_jurnal_manajemen')->where('STATUS_JURNAL_MANAJEMEN', 'Menunggu')->count();
            } else {
                $pendingJurnal += \DB::table('tr_jurnal_manajemen')
                    ->where('NIP_KARYAWAN', $user->NIP_KARYAWAN)
                    ->whereIn('STATUS_JURNAL_MANAJEMEN', ['Menunggu', 'Ditolak'])
                    ->count();
            }

            // Jurnal Wali Kelas
            if ($hasMenu('jurnal_wali_validate') || $hasMenu('jurnal_wali_sign')) {
                $pendingJurnal += \DB::table('tr_jurnal_walikelas')->where('STATUS_JURNAL_WALI', 'Menunggu')->count();
            } else {
                $pendingJurnal += \DB::table('tr_jurnal_walikelas')
                    ->where('NIP_KARYAWAN', $user->NIP_KARYAWAN)
                    ->whereIn('STATUS_JURNAL_WALI', ['Menunggu', 'Ditolak'])
                    ->count();
            }

            // 3. Evaluasi Mandiri Menunggu (Role-based)
            $pendingEvaluasi = 0;
            if ($hasMenu('evaluasi_mandiri_validate') || $hasMenu('evaluasi_mandiri_sign')) {
                $pendingEvaluasi = \DB::table('tr_evaluasi_mandiri')->where('STATUS_EVAL_MANDIRI', 'Menunggu')->count();
            } else {
                $pendingEvaluasi = \DB::table('tr_evaluasi_mandiri')
                    ->where('NIP_KARYAWAN', $user->NIP_KARYAWAN)
                    ->whereIn('STATUS_EVAL_MANDIRI', ['Menunggu', 'Ditolak'])
                    ->count();
            }

            // 4. PKG Periode Aktif (Role-based)
            $pkgAktif = 0;
            if ($hasMenu('pkg_sign') || $hasMenu('mst_pkg_read')) {
                $pkgAktif = \DB::table('tr_pkg')->whereIn('STATUS_TR_PKG', ['scheduled', 'submitted'])->count();
            } else {
                $pkgAktif = \DB::table('tr_pkg')
                    ->where(function ($query) use ($user) {
                        $query->where('NIP_KARYAWAN', $user->NIP_KARYAWAN)
                            ->orWhere('NIP_EVALUATOR_PKG', $user->NIP_KARYAWAN);
                    })
                    ->whereIn('STATUS_TR_PKG', ['scheduled', 'submitted'])
                    ->count();
            }

            // 5. Recent activities
            $userNip = $user->NIP_KARYAWAN;
            $isGlobal = $hasMenu('karyawan_read') || $hasMenu('jurnal_guru_validate') || $hasMenu('jurnal_karyawan_validate') || $hasMenu('jurnal_manajemen_validate') || $hasMenu('jurnal_wali_validate') || $hasMenu('evaluasi_mandiri_validate') || $hasMenu('pkg_sign');

            $activities = [];

            // Jurnal Guru
            $q1 = \DB::table('tr_jurnal_mengajar as j')
                ->join('mst_karyawan as k', 'j.NIP_KARYAWAN', '=', 'k.NIP_KARYAWAN')
                ->select('j.TGL_PENYERAHAN as tgl', 'k.NAMA_KARYAWAN as nama_karyawan', \DB::raw('"Jurnal Mengajar Guru" as jenis'), 'j.STATUS_JURNAL_MENGAJAR as status', 'j.ID_JURNAL_MENGAJAR as sorting_id');
            if (!$isGlobal) {
                $q1->where('j.NIP_KARYAWAN', $userNip);
            }
            $activities = array_merge($activities, $q1->orderBy('j.ID_JURNAL_MENGAJAR', 'desc')->limit(5)->get()->toArray());

            // Jurnal Karyawan
            $q2 = \DB::table('tr_jurnal_karyawan as j')
                ->join('mst_karyawan as k', 'j.NIP_KARYAWAN', '=', 'k.NIP_KARYAWAN')
                ->select('j.TGL_PENYERAHAN_KARYAWAN as tgl', 'k.NAMA_KARYAWAN as nama_karyawan', \DB::raw('"Jurnal Harian Karyawan" as jenis'), 'j.STATUS_J_KARYAWAN as status', 'j.ID_TR_JURNAL_KARYAWAN as sorting_id');
            if (!$isGlobal) {
                $q2->where('j.NIP_KARYAWAN', $userNip);
            }
            $activities = array_merge($activities, $q2->orderBy('j.ID_TR_JURNAL_KARYAWAN', 'desc')->limit(5)->get()->toArray());

            // Jurnal Manajemen
            $q3 = \DB::table('tr_jurnal_manajemen as j')
                ->join('mst_karyawan as k', 'j.NIP_KARYAWAN', '=', 'k.NIP_KARYAWAN')
                ->select('j.TGL_PENYERAHAN_MANAJEMEN as tgl', 'k.NAMA_KARYAWAN as nama_karyawan', \DB::raw('"Jurnal Harian Manajemen" as jenis'), 'j.STATUS_JURNAL_MANAJEMEN as status', 'j.ID_JURNAL_MANAJEMEN as sorting_id');
            if (!$isGlobal) {
                $q3->where('j.NIP_KARYAWAN', $userNip);
            }
            $activities = array_merge($activities, $q3->orderBy('j.ID_JURNAL_MANAJEMEN', 'desc')->limit(5)->get()->toArray());

            // Jurnal Wali
            $q4 = \DB::table('tr_jurnal_walikelas as j')
                ->join('mst_karyawan as k', 'j.NIP_KARYAWAN', '=', 'k.NIP_KARYAWAN')
                ->select('j.TGL_PENYERAHAN_WALI as tgl', 'k.NAMA_KARYAWAN as nama_karyawan', \DB::raw('"Jurnal Wali Kelas" as jenis'), 'j.STATUS_JURNAL_WALI as status', 'j.ID_JURNAL_WALI as sorting_id');
            if (!$isGlobal) {
                $q4->where('j.NIP_KARYAWAN', $userNip);
            }
            $activities = array_merge($activities, $q4->orderBy('j.ID_JURNAL_WALI', 'desc')->limit(5)->get()->toArray());

            // Evaluasi Mandiri
            $q5 = \DB::table('tr_evaluasi_mandiri as e')
                ->join('mst_karyawan as k', 'e.NIP_KARYAWAN', '=', 'k.NIP_KARYAWAN')
                ->select('e.TGL_EVALUASI_MANDIRI as tgl', 'k.NAMA_KARYAWAN as nama_karyawan', \DB::raw('"Evaluasi Mandiri" as jenis'), 'e.STATUS_EVAL_MANDIRI as status', 'e.ID_TR_EVALUASI_MANDIRI as sorting_id');
            if (!$isGlobal) {
                $q5->where('e.NIP_KARYAWAN', $userNip);
            }
            $activities = array_merge($activities, $q5->orderBy('e.ID_TR_EVALUASI_MANDIRI', 'desc')->limit(5)->get()->toArray());

            // PKG
            $q6 = \DB::table('tr_pkg as p')
                ->join('mst_karyawan as k', 'p.NIP_KARYAWAN', '=', 'k.NIP_KARYAWAN')
                ->select('p.TGL_TR_PKG as tgl', 'k.NAMA_KARYAWAN as nama_karyawan', \DB::raw('"Penilaian Kinerja Guru (PKG)" as jenis'), 'p.STATUS_TR_PKG as status', 'p.ID_TR_PKG as sorting_id');
            if (!$isGlobal) {
                $q6->where('p.NIP_KARYAWAN', $userNip);
            }
            $activities = array_merge($activities, $q6->orderBy('p.ID_TR_PKG', 'desc')->limit(5)->get()->toArray());

            // Sort by tgl desc, then sorting_id desc
            usort($activities, function ($a, $b) {
                $cmp = strcmp($b->tgl, $a->tgl);
                if ($cmp === 0) {
                    return $b->sorting_id <=> $a->sorting_id;
                }
                return $cmp;
            });

            $activities = array_slice($activities, 0, 5);

            $recent_activities = array_map(function ($act) {
                $status = $act->status;
                if ($act->jenis === 'Penilaian Kinerja Guru (PKG)') {
                    if ($status === 'scheduled') $status = 'Menunggu';
                    if ($status === 'submitted') $status = 'Sudah Divalidasi';
                    if ($status === 'validated') $status = 'Sudah Ditandatangani';
                }
                
                return [
                    'tgl_penyerahan' => $act->tgl,
                    'nama_karyawan' => $act->nama_karyawan,
                    'jenis_laporan' => $act->jenis,
                    'status' => $status
                ];
            }, $activities);

            $data = [
                'total_karyawan' => $totalKaryawan,
                'pending_jurnal' => $pendingJurnal,
                'pending_evaluasi' => $pendingEvaluasi,
                'pkg_aktif' => $pkgAktif,
                'recent_activities' => $recent_activities,
            ];

            return ApiResponse::success($data, "Summary dashboard berhasil dimuat");
        } catch (\Exception $e) {
            return ApiResponse::error("Gagal memuat summary dashboard: " . $e->getMessage(), 500);
        }
    }

    /**
     * Mendapatkan data grafik dashboard (jabatan, trend_jurnal).
     */
    public function charts(Request $request): JsonResponse
    {
        try {
            // 1. Sebaran Karyawan Berdasarkan Jabatan
            $jabatan = \DB::table('ref_jabatan_str as j')
                ->join('tr_jabatan as t', 'j.ID_JABATAN', '=', 't.ID_JABATAN')
                ->join('mst_karyawan as k', 't.NIP_KARYAWAN', '=', 'k.NIP_KARYAWAN')
                ->where('k.IS_DELETE', false)
                ->where('j.IS_VALID_JABATAN', true)
                ->where('t.TGL_MULAI_JABATAN', '<=', now()->toDateString())
                ->where('t.TGL_SELESAI_JABATAN', '>=', now()->toDateString())
                ->select('j.DESKRIPSI_JABATAN as nama_jabatan', \DB::raw('count(DISTINCT k.NIP_KARYAWAN) as jumlah'))
                ->groupBy('j.DESKRIPSI_JABATAN')
                ->orderBy('jumlah', 'desc')
                ->get();

            // 2. Trend Penyelesaian Jurnal (6 Bulan Terakhir)
            $trend_jurnal = [];
            for ($i = 5; $i >= 0; $i--) {
                $month = now()->subMonths($i);
                $bulanStr = $month->translatedFormat('F Y');
                $yearMonth = $month->format('Y-m');

                // Jurnal Mengajar
                $guru = \DB::table('tr_jurnal_mengajar')
                    ->whereIn('STATUS_JURNAL_MENGAJAR', ['Sudah Divalidasi', 'Sudah Ditandatangani'])
                    ->whereRaw("DATE_FORMAT(TGL_PENYERAHAN, '%Y-%m') = ?", [$yearMonth])
                    ->count();

                // Jurnal Karyawan
                $karyawan = \DB::table('tr_jurnal_karyawan')
                    ->whereIn('STATUS_J_KARYAWAN', ['Sudah Divalidasi', 'Sudah Ditandatangani'])
                    ->whereRaw("DATE_FORMAT(TGL_PENYERAHAN_KARYAWAN, '%Y-%m') = ?", [$yearMonth])
                    ->count();

                // Jurnal Manajemen
                $manajemen = \DB::table('tr_jurnal_manajemen')
                    ->whereIn('STATUS_JURNAL_MANAJEMEN', ['Sudah Divalidasi', 'Sudah Ditandatangani'])
                    ->whereRaw("DATE_FORMAT(TGL_PENYERAHAN_MANAJEMEN, '%Y-%m') = ?", [$yearMonth])
                    ->count();

                // Jurnal Wali Kelas
                $wali = \DB::table('tr_jurnal_walikelas')
                    ->whereIn('STATUS_JURNAL_WALI', ['Sudah Divalidasi', 'Sudah Ditandatangani'])
                    ->whereRaw("DATE_FORMAT(TGL_PENYERAHAN_WALI, '%Y-%m') = ?", [$yearMonth])
                    ->count();

                $trend_jurnal[] = [
                    'bulan' => $bulanStr,
                    'jumlah_jurnal' => $guru + $karyawan + $manajemen + $wali
                ];
            }

            return ApiResponse::success([
                'jabatan' => $jabatan,
                'trend_jurnal' => $trend_jurnal
            ], "Data grafik dashboard berhasil dimuat");
        } catch (\Exception $e) {
            return ApiResponse::error("Gagal memuat grafik dashboard: " . $e->getMessage(), 500);
        }
    }
}
