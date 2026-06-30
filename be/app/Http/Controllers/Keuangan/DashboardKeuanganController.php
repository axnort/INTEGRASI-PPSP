<?php

namespace App\Http\Controllers\Keuangan;

use Illuminate\Http\Request;
use App\Models\Keuangan\MstProgramKerja;
use App\Models\Keuangan\FpdAnggaran;
use App\Models\Keuangan\TagihanSiswa;
use App\Models\Keuangan\TrPembayaran;
use App\Models\Keuangan\TrPenerimaan;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use App\Responses\ApiResponse;

class DashboardKeuanganController extends Controller
{
    public function summary(Request $request)
    {
        $startDate = $request->get('start_date');
        $endDate = $request->get('end_date');
        $idUnit = $request->get('id_unit');

        // ---------------------------------------------------------
        // 1. Penerimaan Umum (BKM - Non Tagihan)
        // ---------------------------------------------------------
        $penerimaanQuery = TrPenerimaan::whereNotNull('NIP_PENERIMA');
        if ($startDate) $penerimaanQuery->where('TANGGAL_TR_PENERIMAAN', '>=', $startDate);
        if ($endDate) $penerimaanQuery->where('TANGGAL_TR_PENERIMAAN', '<=', $endDate);
        $totalPenerimaan = (float) $penerimaanQuery->sum('JUMLAH_TR_PENERIMAAN');

        // ---------------------------------------------------------
        // 2. Pengeluaran (BKK - FPD)
        // ---------------------------------------------------------
        $pengeluaranQuery = FpdAnggaran::whereNotNull('NIP_VALIDATOR_FPD')
            ->whereHas('programKerja', function($q) use ($idUnit) {
                $q->where(function($sq) {
                    $sq->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                });
                if ($idUnit) $q->where('ID_UNIT', $idUnit);
            });
        
        if ($startDate) $pengeluaranQuery->where('TGL_FPD', '>=', $startDate);
        if ($endDate) $pengeluaranQuery->where('TGL_FPD', '<=', $endDate);
        
        $totalPengeluaran = (float) $pengeluaranQuery->sum('NOMINAL_FPD');

        // ---------------------------------------------------------
        // 3. Pembayaran Siswa (Tagihan)
        // ---------------------------------------------------------
        $pembayaranQuery = TrPembayaran::whereNotNull('NIP_VALIDATOR_PEMBAYARAN');
        if ($startDate) $pembayaranQuery->where('TGL_BAYAR', '>=', $startDate);
        if ($endDate) $pembayaranQuery->where('TGL_BAYAR', '<=', $endDate);
        $totalPembayaranSiswa = (float) $pembayaranQuery->sum('JUMLAH_BAYAR');

        // ---------------------------------------------------------
        // 4. Saldo / Kas Akhir (BKU Logic)
        // ---------------------------------------------------------
        $saldo = ($totalPenerimaan + $totalPembayaranSiswa) - $totalPengeluaran;

        // ---------------------------------------------------------
        // 5. Transaksi Terkini
        // ---------------------------------------------------------
        $recentTransactions = collect();

        // 3 FPD Terkini
        $recentFpd = FpdAnggaran::with(['programKerja'])
            ->whereNotNull('NIP_VALIDATOR_FPD')
            ->orderBy('TGL_FPD', 'desc')
            ->limit(3)->get()->map(fn($f) => [
                'type' => 'BKK',
                'label' => $f->programKerja?->PROGRAM_KERJA,
                'tanggal' => $f->TGL_FPD->format('Y-m-d'),
                'nominal' => (float) $f->NOMINAL_FPD,
                'status' => 'success'
            ]);

        // 3 Penerimaan Terkini
        $recentBkm = TrPenerimaan::orderBy('TANGGAL_TR_PENERIMAAN', 'desc')
            ->limit(3)->get()->map(fn($p) => [
                'type' => 'BKM',
                'label' => $p->DESKRIPSI_TR_PENERIMAAN,
                'tanggal' => $p->TANGGAL_TR_PENERIMAAN->format('Y-m-d'),
                'nominal' => (float) $p->JUMLAH_TR_PENERIMAAN,
                'status' => 'primary'
            ]);

        return ApiResponse::success([
                'summary' => [
                    'penerimaan_umum' => $totalPenerimaan,
                    'pengeluaran_umum' => $totalPengeluaran,
                    'pembayaran_siswa' => $totalPembayaranSiswa,
                    'saldo_akhir' => $saldo,
                ],
                'recent_transactions' => $recentTransactions->concat($recentFpd)->concat($recentBkm)->sortByDesc('tanggal')->values()
        ], 'Berhasil mengambil summary dashboard keuangan.');
    }

    public function charts(Request $request)
    {
        $idUnit = $request->get('id_unit');
        $startDate = $request->get('start_date');
        $endDate = $request->get('end_date');
        
        // 1. Tren Arus Kas
        $cashflow = [];
        if ($startDate && $endDate) {
            $start = Carbon::parse($startDate)->startOfMonth();
            $end = Carbon::parse($endDate)->startOfMonth();
            $months = [];
            while ($start <= $end) {
                $months[] = clone $start;
                $start->addMonth();
            }
        } else {
            $months = [];
            for ($i = 5; $i >= 0; $i--) {
                $months[] = Carbon::now()->subMonths($i)->startOfMonth();
            }
        }

        foreach ($months as $date) {
            $month = $date->format('m');
            $year = $date->format('Y');

            $incomeSiswa = TrPembayaran::whereNotNull('NIP_VALIDATOR_PEMBAYARAN')
                ->whereMonth('TGL_BAYAR', $month)->whereYear('TGL_BAYAR', $year)
                ->when($startDate, fn($q) => $q->whereDate('TGL_BAYAR', '>=', $startDate))
                ->when($endDate, fn($q) => $q->whereDate('TGL_BAYAR', '<=', $endDate))
                ->sum('JUMLAH_BAYAR');

            $incomeLain = TrPenerimaan::whereNotNull('NIP_PENERIMA')
                ->whereMonth('TANGGAL_TR_PENERIMAAN', $month)->whereYear('TANGGAL_TR_PENERIMAAN', $year)
                ->when($startDate, fn($q) => $q->whereDate('TANGGAL_TR_PENERIMAAN', '>=', $startDate))
                ->when($endDate, fn($q) => $q->whereDate('TANGGAL_TR_PENERIMAAN', '<=', $endDate))
                ->sum('JUMLAH_TR_PENERIMAAN');

            $expense = FpdAnggaran::whereNotNull('NIP_VALIDATOR_FPD')
                ->whereHas('programKerja', function($q) use ($idUnit) {
                    if ($idUnit) $q->where('ID_UNIT', $idUnit);
                })
                ->whereMonth('TGL_FPD', $month)->whereYear('TGL_FPD', $year)
                ->when($startDate, fn($q) => $q->whereDate('TGL_FPD', '>=', $startDate))
                ->when($endDate, fn($q) => $q->whereDate('TGL_FPD', '<=', $endDate))
                ->sum('NOMINAL_FPD');

            $cashflow[] = [
                'month' => $date->translatedFormat('M Y'),
                'income' => (float) ($incomeSiswa + $incomeLain),
                'expense' => (float) $expense,
            ];
        }

        // 2. Pengeluaran per COA
        $expenseByCategory = FpdAnggaran::whereNotNull('NIP_VALIDATOR_FPD')
            ->join('mst_program_kerja', 'fpd_anggaran.ID_PROGRAM_KERJA', '=', 'mst_program_kerja.ID_PROGRAM_KERJA')
            ->join('mst_coa', 'mst_program_kerja.ID_MASTER_COA', '=', 'mst_coa.ID_MASTER_COA')
            ->when($idUnit, fn($q) => $q->where('mst_program_kerja.ID_UNIT', $idUnit))
            ->when($startDate, fn($q) => $q->whereDate('fpd_anggaran.TGL_FPD', '>=', $startDate))
            ->when($endDate, fn($q) => $q->whereDate('fpd_anggaran.TGL_FPD', '<=', $endDate))
            ->select('mst_coa.DESKRIPSI_COA as label', DB::raw('SUM(fpd_anggaran.NOMINAL_FPD) as value'))
            ->groupBy('mst_coa.ID_MASTER_COA', 'mst_coa.DESKRIPSI_COA')
            ->orderBy('value', 'desc')->get();

        // 3. Tagihan per Kategori
        $tagihanByCategory = TagihanSiswa::join('ref_jenis_tagihan', 'tagihan_siswa.ID_JENIS_TAGIHAN', '=', 'ref_jenis_tagihan.ID_JENIS_TAGIHAN')
            ->when($startDate, fn($q) => $q->whereDate('DUEDATETIME_TAGIHAN_SISWA', '>=', $startDate))
            ->when($endDate, fn($q) => $q->whereDate('DUEDATETIME_TAGIHAN_SISWA', '<=', $endDate))
            ->select('ref_jenis_tagihan.DESKRIPSI_JENIS_TAGIHAN as label', DB::raw('SUM(tagihan_siswa.JUMLAH_TAGIHAN_SISWA) as value'))
            ->groupBy('ref_jenis_tagihan.ID_JENIS_TAGIHAN', 'ref_jenis_tagihan.DESKRIPSI_JENIS_TAGIHAN')
            ->get();

        // 4. Status Pembayaran Tagihan (Pie Chart - Lunas, Mencicil, Belum Bayar)
        $tagihans = TagihanSiswa::when($startDate, fn($q) => $q->whereDate('DUEDATETIME_TAGIHAN_SISWA', '>=', $startDate))
            ->when($endDate, fn($q) => $q->whereDate('DUEDATETIME_TAGIHAN_SISWA', '<=', $endDate))
            ->withSum(['trPembayarans' => function($q) {
                $q->whereNotNull('NIP_VALIDATOR_PEMBAYARAN');
            }], 'JUMLAH_BAYAR')->get();

        $lunasCount = 0;
        $cicilCount = 0;
        $belumCount = 0;

        foreach ($tagihans as $t) {
            $paid = (float) ($t->tr_pembayarans_sum_jumlah_bayar ?? 0);
            $total = (float) $t->JUMLAH_TAGIHAN_SISWA;

            if ($paid >= $total && $total > 0) {
                $lunasCount++;
            } elseif ($paid > 0) {
                $cicilCount++;
            } else {
                $belumCount++;
            }
        }
        
        $paymentStatus = [
            ['label' => 'Lunas', 'value' => $lunasCount],
            ['label' => 'Mencicil', 'value' => $cicilCount],
            ['label' => 'Belum Bayar', 'value' => $belumCount],
        ];

        return ApiResponse::success([
                'cashflow' => $cashflow,
                'expense_by_category' => $expenseByCategory,
                'payment_status' => $paymentStatus,
                'tagihan_by_category' => $tagihanByCategory,
        ], 'Berhasil mengambil chart dashboard keuangan.');
    }
}
