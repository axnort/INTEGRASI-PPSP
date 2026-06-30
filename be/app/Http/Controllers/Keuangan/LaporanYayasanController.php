<?php

namespace App\Http\Controllers\Keuangan;

use App\Exports\Keuangan\YayasanExport;
use App\Models\Keuangan\FpdAnggaran;
use App\Models\Keuangan\TrPenerimaan;
use App\Models\Keuangan\RefTahunAnggaran;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;
use App\Responses\ApiResponse;

class LaporanYayasanController extends Controller
{
    /**
     * List endpoint: returns all BKM (penerimaan) & BKK (pengeluaran/FPD)
     * transactions as a flat financial report, filtered by tahun anggaran.
     */
    public function index(Request $request)
    {
        $transactions = $this->buildTransactions($request);

        // Calculate summaries
        $totalMasuk = $transactions->where('type', 'BKM')->sum('nominal');
        $totalKeluar = $transactions->where('type', 'BKK')->sum('nominal');
        $saldo = $totalMasuk - $totalKeluar;

        return ApiResponse::success([
            'data' => $transactions->values(),
            'summary' => [
                'total_masuk' => (float) $totalMasuk,
                'total_keluar' => (float) $totalKeluar,
                'saldo' => (float) $saldo,
                'total_transaksi' => $transactions->count(),
            ],
        ], 'Berhasil mengambil laporan yayasan.');
    }

    /**
     * Export to Excel.
     */
    public function exportExcel(Request $request)
    {
        $transactions = $this->buildTransactions($request);

        $totalMasuk = $transactions->where('type', 'BKM')->sum('nominal');
        $totalKeluar = $transactions->where('type', 'BKK')->sum('nominal');
        $saldo = $totalMasuk - $totalKeluar;

        $ta = null;
        if ($request->filled('id_ta_anggaran')) {
            $ta = RefTahunAnggaran::find($request->input('id_ta_anggaran'));
        }
        $taLabel = $ta ? $ta->DESKRIPSI_TAHUN_ANGGARAN : 'semua';

        return Excel::download(
            new YayasanExport($transactions, $totalMasuk, $totalKeluar, $saldo, $taLabel),
            'laporan_keuangan_yayasan_' . $taLabel . '_' . date('Ymd_His') . '.xlsx'
        );
    }

    /**
     * Build merged BKM + BKK transactions, filtered by tahun anggaran date range.
     */
    private function buildTransactions(Request $request)
    {
        // Resolve date range from tahun anggaran
        $startDate = null;
        $endDate = null;

        if ($request->filled('id_ta_anggaran')) {
            $ta = RefTahunAnggaran::find($request->input('id_ta_anggaran'));
            if ($ta) {
                $year = null;
                // Try to extract year from DESKRIPSI_TAHUN_ANGGARAN or tahun field
                if (isset($ta->DESKRIPSI_TAHUN_ANGGARAN)) {
                    preg_match('/\d{4}/', $ta->DESKRIPSI_TAHUN_ANGGARAN, $matches);
                    $year = $matches[0] ?? null;
                }
                if (!$year && isset($ta->tahun)) {
                    preg_match('/\d{4}/', (string) $ta->tahun, $matches);
                    $year = $matches[0] ?? null;
                }
                if ($year) {
                    $startDate = "{$year}-01-01";
                    $endDate = "{$year}-12-31";
                }
            }
        }

        // BKM - Penerimaan (income)
        $bkmQuery = TrPenerimaan::with(['refPenerimaan', 'penerima'])
            ->whereNotNull('NIP_PENERIMA');

        if ($startDate) $bkmQuery->where('TANGGAL_TR_PENERIMAAN', '>=', $startDate);
        if ($endDate) $bkmQuery->where('TANGGAL_TR_PENERIMAAN', '<=', $endDate);

        $bkmData = $bkmQuery->orderBy('TANGGAL_TR_PENERIMAAN', 'desc')
            ->get()
            ->map(fn($p) => [
                'type' => 'BKM',
                'label' => $p->DESKRIPSI_TR_PENERIMAAN ?? '-',
                'tanggal' => $p->TANGGAL_TR_PENERIMAAN?->format('Y-m-d') ?? '-',
                'nominal' => (float) $p->JUMLAH_TR_PENERIMAAN,
                'keterangan' => optional($p->refPenerimaan)->DESKRIPSI_REF_PENERIMAAN ?? '-',
                'petugas' => optional($p->penerima)->NAMA_LENGKAP_GELAR
                    ?: optional($p->penerima)->NAMA_KARYAWAN ?? '-',
            ]);

        // BKK - FPD Pengeluaran (expense)
        $bkkQuery = FpdAnggaran::with(['programKerja', 'validator'])
            ->whereNotNull('NIP_VALIDATOR_FPD')
            ->whereHas('programKerja', function ($q) {
                $q->where(function ($sq) {
                    $sq->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                });
            });

        if ($startDate) $bkkQuery->where('TGL_FPD', '>=', $startDate);
        if ($endDate) $bkkQuery->where('TGL_FPD', '<=', $endDate);

        $bkkData = $bkkQuery->orderBy('TGL_FPD', 'desc')
            ->get()
            ->map(fn($f) => [
                'type' => 'BKK',
                'label' => $f->programKerja?->PROGRAM_KERJA ?? '-',
                'tanggal' => $f->TGL_FPD?->format('Y-m-d') ?? '-',
                'nominal' => (float) $f->NOMINAL_FPD,
                'keterangan' => $f->programKerja?->PROGRAM_KERJA ?? '-',
                'petugas' => optional($f->validator)->NAMA_LENGKAP_GELAR
                    ?: optional($f->validator)->NAMA_KARYAWAN ?? '-',
            ]);

        // Merge and sort by date descending
        return $bkmData->concat($bkkData)->sortByDesc('tanggal');
    }
}
