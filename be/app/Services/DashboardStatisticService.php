<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class DashboardStatisticService
{
    /**
     * Get summary statistik jurnal dan evaluasi.
     */
    public function getSummary(?string $tahunAjaran, ?int $semester): array
    {
        [$start, $end] = $this->tentukanPeriode($tahunAjaran, $semester);

        $activeKaryawan = DB::table('mst_karyawan')
            ->where('IS_DELETE', false)
            ->select('NIP_KARYAWAN as nip_karyawan', 'JABATAN_FUNGSIONAL as jabatan_fungsional')
            ->get();

        $totalPopulasi = $activeKaryawan->count();
        $populasiGuru = 0;
        $populasiKaryawan = 0;

        $guruNips = [];
        $karyawanNips = [];

        foreach ($activeKaryawan as $k) {
            if (str_contains(strtolower($k->jabatan_fungsional ?? ''), 'guru')) {
                $populasiGuru++;
                $guruNips[] = $k->nip_karyawan;
            } else {
                $populasiKaryawan++;
                $karyawanNips[] = $k->nip_karyawan;
            }
        }

        // Ambil NIP yang sudah membuat evaluasi
        $evaluasiNips = DB::table('tr_evaluasi_mandiri')
            ->whereBetween('TGL_EVALUASI_MANDIRI', [$start->toDateString(), $end->toDateString()])
            ->pluck('NIP_KARYAWAN')
            ->unique()
            ->toArray();

        // Ambil NIP yang sudah membuat jurnal
        $jurnalManajemen = DB::table('tr_jurnal_manajemen')
            ->whereBetween('TGL_PENYERAHAN_MANAJEMEN', [$start->toDateString(), $end->toDateString()])
            ->select('NIP_KARYAWAN as nip_karyawan');
            
        $jurnalMengajar = DB::table('tr_jurnal_mengajar')
            ->whereBetween('TGL_PENYERAHAN', [$start->toDateString(), $end->toDateString()])
            ->select('NIP_KARYAWAN as nip_karyawan');
            
        $jurnalWali = DB::table('tr_jurnal_walikelas')
            ->whereBetween('TGL_PENYERAHAN_WALI', [$start->toDateString(), $end->toDateString()])
            ->select('NIP_KARYAWAN as nip_karyawan');
            
        $jurnalKaryawanTable = DB::table('tr_jurnal_karyawan')
            ->whereBetween('TGL_PENYERAHAN_KARYAWAN', [$start->toDateString(), $end->toDateString()])
            ->select('NIP_KARYAWAN as nip_karyawan');

        $queryJurnal = $jurnalManajemen
            ->union($jurnalMengajar)
            ->union($jurnalWali)
            ->union($jurnalKaryawanTable);

        $jurnalNips = DB::query()->fromSub($queryJurnal, 'jurnal_users')
            ->pluck('nip_karyawan')
            ->unique()
            ->toArray();

        // Helper untuk menghitung statistik
        $hitungStatistik = function($nipsSudah, $targetNips, $totalTargetPopulasi) {
            if ($totalTargetPopulasi == 0) {
                return [
                    'sudah_membuat' => ['jumlah' => 0, 'persentase' => 0],
                    'belum_membuat' => ['jumlah' => 0, 'persentase' => 0],
                ];
            }
            $sudah = count(array_intersect($nipsSudah, $targetNips));
            $belum = $totalTargetPopulasi - $sudah;
            return [
                'sudah_membuat' => [
                    'jumlah' => $sudah,
                    'persentase' => (int) round(($sudah / $totalTargetPopulasi) * 100)
                ],
                'belum_membuat' => [
                    'jumlah' => $belum,
                    'persentase' => (int) round(($belum / $totalTargetPopulasi) * 100)
                ],
            ];
        };

        // Helper untuk gabungan
        $hitungTotalStatistik = function($nipsSudah, $allNips, $totalAllPopulasi) {
             if ($totalAllPopulasi == 0) {
                return [
                    'sudah_membuat' => ['jumlah' => 0, 'persentase' => 0],
                    'belum_membuat' => ['jumlah' => 0, 'persentase' => 0],
                ];
            }
            $sudah = count(array_intersect($nipsSudah, $allNips));
            $belum = $totalAllPopulasi - $sudah;
            return [
                'sudah_membuat' => [
                    'jumlah' => $sudah,
                    'persentase' => (int) round(($sudah / $totalAllPopulasi) * 100)
                ],
                'belum_membuat' => [
                    'jumlah' => $belum,
                    'persentase' => (int) round(($belum / $totalAllPopulasi) * 100)
                ],
            ];
        };

        $allNips = array_merge($guruNips, $karyawanNips);

        return [
            'periode' => [
                'start' => $start->toDateString(),
                'end' => $end->toDateString(),
                'tahun_ajaran' => $tahunAjaran,
                'semester' => $semester,
            ],
            'populasi' => [
                'total' => $totalPopulasi,
                'guru' => $populasiGuru,
                'karyawan' => $populasiKaryawan,
            ],
            'statistik_jurnal' => [
                'total' => $hitungTotalStatistik($jurnalNips, $allNips, $totalPopulasi),
                'guru' => $hitungStatistik($jurnalNips, $guruNips, $populasiGuru),
                'karyawan' => $hitungStatistik($jurnalNips, $karyawanNips, $populasiKaryawan),
            ],
            'statistik_evaluasi' => [
                'total' => $hitungTotalStatistik($evaluasiNips, $allNips, $totalPopulasi),
                'guru' => $hitungStatistik($evaluasiNips, $guruNips, $populasiGuru),
                'karyawan' => $hitungStatistik($evaluasiNips, $karyawanNips, $populasiKaryawan),
            ]
        ];
    }

    private function tentukanPeriode(?string $tahunAjaran, ?int $semester): array
    {
        if ($tahunAjaran && $semester) {
            $parts = explode('/', $tahunAjaran);
            if (count($parts) == 2) {
                $y1 = $parts[0];
                $y2 = $parts[1];
                
                if ($semester == 1) {
                    return [Carbon::parse("$y1-07-01"), Carbon::parse("$y1-12-31")];
                } else {
                    return [Carbon::parse("$y2-01-01"), Carbon::parse("$y2-06-30")];
                }
            }
        }

        $now = Carbon::now();
        $month = $now->month;
        $valTahun = $now->year;
        
        if ($month >= 7) {
            return [Carbon::parse("$valTahun-07-01"), Carbon::parse("$valTahun-12-31")];
        } else {
            return [Carbon::parse("$valTahun-01-01"), Carbon::parse("$valTahun-06-30")];
        }
    }
}
