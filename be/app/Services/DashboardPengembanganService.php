<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;
use Carbon\Carbon;

class DashboardPengembanganService
{
    /**
     * Get summary for both training and achievements.
     */
    public function getSummary(?string $tahunAjaran = null, ?int $semester = null): array
    {
        $cacheKey = "dashboard_pengembangan_" . ($tahunAjaran ? str_replace('/', '_', $tahunAjaran) : 'current') . "_" . ($semester ?? 'current');

        // Cache for 6 hours (360 minutes) to reduce load, as dashboard queries are heavy
        return Cache::remember($cacheKey, 360, function () use ($tahunAjaran, $semester) {
            [$start, $end, $tahun, $smt] = $this->tentukanPeriode($tahunAjaran, $semester);

            return [
                'periode' => [
                    'start' => $start->toDateString(),
                    'end' => $end->toDateString(),
                    'tahun_ajaran' => $tahun,
                    'semester' => $smt,
                ],
                'pelatihan' => $this->getTrainingSummary($start, $end),
                'prestasi' => $this->getAchievementSummary($start, $end),
            ];
        });
    }

    /**
     * Get statistics for Pelatihan.
     */
    private function getTrainingSummary(Carbon $start, Carbon $end): array
    {
        // Total all time
        $totalAllTime = DB::table('tr_prestasi_pelatihan_karyawan')
            ->where('JENIS_PRESTASI_PELATIHAN', 'Pelatihan')
            ->where('STATUS_PRESTASI_PELATIHAN', '!=', 'Dihapus')
            ->count();

        // Periode aktif
        $dataPeriodeAktif = DB::table('tr_prestasi_pelatihan_karyawan as p')
            ->join('mst_karyawan as k', 'p.NIP_KARYAWAN', '=', 'k.NIP_KARYAWAN')
            ->select('k.JABATAN_FUNGSIONAL as jabatan_fungsional', DB::raw('count(p.ID_PRESTASI_PELATIHAN) as total'))
            ->where('p.JENIS_PRESTASI_PELATIHAN', 'Pelatihan')
            ->where('p.STATUS_PRESTASI_PELATIHAN', '!=', 'Dihapus')
            ->whereBetween('p.TGL_PRESTASI_PELATIHAN', [$start->toDateString(), $end->toDateString()])
            ->groupBy('k.JABATAN_FUNGSIONAL')
            ->get();

        $guru = 0;
        $karyawan = 0;
        $totalPeriode = 0;

        foreach ($dataPeriodeAktif as $row) {
            if ($row->jabatan_fungsional === 'Guru') {
                $guru += $row->total;
            } else {
                $karyawan += $row->total;
            }
            $totalPeriode += $row->total;
        }

        return [
            'total_all_time' => $totalAllTime,
            'periode_aktif' => [
                'total' => $totalPeriode,
                'guru' => $guru,
                'karyawan' => $karyawan,
            ],
        ];
    }

    /**
     * Get statistics for Prestasi.
     */
    private function getAchievementSummary(Carbon $start, Carbon $end): array
    {
        // Total all time
        $totalAllTime = DB::table('tr_prestasi_pelatihan_karyawan')
            ->where('JENIS_PRESTASI_PELATIHAN', 'Prestasi')
            ->where('STATUS_PRESTASI_PELATIHAN', '!=', 'Dihapus')
            ->count();

        // Periode aktif
        $dataPeriodeAktif = DB::table('tr_prestasi_pelatihan_karyawan as p')
            ->join('mst_karyawan as k', 'p.NIP_KARYAWAN', '=', 'k.NIP_KARYAWAN')
            ->select('k.JABATAN_FUNGSIONAL as jabatan_fungsional', DB::raw('count(p.ID_PRESTASI_PELATIHAN) as total'))
            ->where('p.JENIS_PRESTASI_PELATIHAN', 'Prestasi')
            ->where('p.STATUS_PRESTASI_PELATIHAN', '!=', 'Dihapus')
            ->whereBetween('p.TGL_PRESTASI_PELATIHAN', [$start->toDateString(), $end->toDateString()])
            ->groupBy('k.JABATAN_FUNGSIONAL')
            ->get();

        $guru = 0;
        $karyawan = 0;
        $totalPeriode = 0;

        foreach ($dataPeriodeAktif as $row) {
            if ($row->jabatan_fungsional === 'Guru') {
                $guru += $row->total;
            } else {
                $karyawan += $row->total;
            }
            $totalPeriode += $row->total;
        }

        // Recent prestasi (limit 5)
        $recent = DB::table('tr_prestasi_pelatihan_karyawan as p')
            ->join('mst_karyawan as k', 'p.NIP_KARYAWAN', '=', 'k.NIP_KARYAWAN')
            ->select('p.NAMA_PRETASI_PELATIHAN as nama', 'k.NAMA_KARYAWAN as karyawan', 'p.TGL_PRESTASI_PELATIHAN as tanggal', 'k.JABATAN_FUNGSIONAL as peran')
            ->where('p.JENIS_PRESTASI_PELATIHAN', 'Prestasi')
            ->where('p.STATUS_PRESTASI_PELATIHAN', '!=', 'Dihapus')
            ->orderByDesc('p.TGL_PRESTASI_PELATIHAN')
            ->limit(5)
            ->get();

        return [
            'total_all_time' => $totalAllTime,
            'periode_aktif' => [
                'total' => $totalPeriode,
                'guru' => $guru,
                'karyawan' => $karyawan,
            ],
            'recent' => $recent->isEmpty() ? [] : $recent->toArray(),
        ];
    }

    /**
     * Helper to determine start and end date of a semester.
     * Returns: [startDate (Carbon), endDate (Carbon), tahunAjaran (String), semester (Int)]
     */
    private function tentukanPeriode(?string $tahunAjaran, ?int $semester): array
    {
        if ($tahunAjaran && $semester) {
            $parts = explode('/', $tahunAjaran);
            if (count($parts) == 2) {
                $y1 = $parts[0];
                $y2 = $parts[1];
                
                if ($semester == 1) {
                    return [Carbon::parse("$y1-07-01"), Carbon::parse("$y1-12-31"), $tahunAjaran, $semester];
                } else {
                    return [Carbon::parse("$y2-01-01"), Carbon::parse("$y2-06-30"), $tahunAjaran, $semester];
                }
            }
        }

        $now = Carbon::now();
        $month = $now->month;
        $valTahun = $now->year;
        
        if ($month >= 7) {
            $thn = $valTahun . '/' . ($valTahun + 1);
            return [Carbon::parse("$valTahun-07-01"), Carbon::parse("$valTahun-12-31"), $thn, 1];
        } else {
            $thn = ($valTahun - 1) . '/' . $valTahun;
            return [Carbon::parse("$valTahun-01-01"), Carbon::parse("$valTahun-06-30"), $thn, 2];
        }
    }
}
