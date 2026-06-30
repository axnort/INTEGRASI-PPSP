<?php

namespace App\Http\Controllers\Keuangan;

use App\Exports\Keuangan\LaporanKasUmumExport;
use App\Exports\Keuangan\LaporanKkExport;
use App\Exports\Keuangan\LaporanKmExport;
use App\Exports\Keuangan\LaporanRkasExport;
use App\Http\Resources\Keuangan\LaporanKasUmumResource;
use App\Http\Resources\Keuangan\LaporanKkResource;
use App\Http\Resources\Keuangan\LaporanKmResource;
use App\Http\Resources\Keuangan\LaporanRkasResource;
use App\Models\Keuangan\DtlProgramKerja;
use App\Models\Keuangan\FpdAnggaran;
use App\Models\Keuangan\TrPembayaran;
use App\Models\Keuangan\TrPenerimaan;
use App\Models\Keuangan\TrPm;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;
use App\Responses\ApiResponse;

class ReportingDashboardController extends Controller
{
    public function laporanPenerimaanKm(Request $request)
    {
        $perPage = $this->getPerPage($request);
        $paginated = $this->buildKmQuery($request)->paginate($perPage);
        $totalNominal = (float) $this->buildKmQuery($request)->sum('JUMLAH_TR_PENERIMAAN');

        $response = $this->paginated(LaporanKmResource::collection($paginated)->resolve(), $paginated);
        $data = $response->getData(true);
        $data['summary'] = [
            'total_data' => $paginated->total(),
            'total_nominal' => $totalNominal,
        ];

        return ApiResponse::success($data, 'Success', $response->status());
    }

    public function laporanPenerimaanKmExportExcel(Request $request)
    {
        return Excel::download(
            new LaporanKmExport($this->buildKmQuery($request)->get()),
            'laporan_penerimaan_km_' . date('Ymd_His') . '.xlsx'
        );
    }

    public function laporanPenerimaanKmExportPdf(Request $request)
    {
        $pdf = Pdf::loadView('exports.laporan_km_pdf', [
            'dataList' => $this->buildKmQuery($request)->get(),
        ])->setPaper('a4', 'landscape');

        return $pdf->download('laporan_penerimaan_km_' . date('Ymd_His') . '.pdf');
    }

    public function laporanPengeluaranKk(Request $request)
    {
        $perPage = $this->getPerPage($request);
        $paginated = $this->buildKkQuery($request)->paginate($perPage);
        $totalNominal = (float) $this->buildKkQuery($request)->sum('NOMINAL_FPD');

        $response = $this->paginated(LaporanKkResource::collection($paginated)->resolve(), $paginated);
        $data = $response->getData(true);
        $data['summary'] = [
            'total_data' => $paginated->total(),
            'total_nominal' => $totalNominal,
        ];

        return ApiResponse::success($data, 'Success', $response->status());
    }

    public function laporanPengeluaranKkExportExcel(Request $request)
    {
        return Excel::download(
            new LaporanKkExport($this->buildKkQuery($request)->get()),
            'laporan_pengeluaran_kk_' . date('Ymd_His') . '.xlsx'
        );
    }

    public function laporanPengeluaranKkExportPdf(Request $request)
    {
        $pdf = Pdf::loadView('exports.laporan_kk_pdf', [
            'dataList' => $this->buildKkQuery($request)->get(),
        ])->setPaper('a4', 'landscape');

        return $pdf->download('laporan_pengeluaran_kk_' . date('Ymd_His') . '.pdf');
    }

    public function laporanRkas(Request $request)
    {
        $perPage = $this->getPerPage($request);
        $paginated = $this->buildRkasQuery($request)->paginate($perPage);
        $totalNominal = (float) $this->buildRkasQuery($request)->sum('NOMINAL');

        $response = $this->paginated(LaporanRkasResource::collection($paginated)->resolve(), $paginated);
        $data = $response->getData(true);
        $data['summary'] = [
            'total_data' => $paginated->total(),
            'total_nominal' => $totalNominal,
        ];

        return ApiResponse::success($data, 'Success', $response->status());
    }

    public function laporanRkasExportExcel(Request $request)
    {
        return Excel::download(
            new LaporanRkasExport($this->buildRkasQuery($request)->get()),
            'laporan_rkas_' . date('Ymd_His') . '.xlsx'
        );
    }

    public function laporanRkasExportPdf(Request $request)
    {
        $pdf = Pdf::loadView('exports.laporan_rkas_pdf', [
            'dataList' => $this->buildRkasQuery($request)->get(),
        ])->setPaper('a4', 'landscape');

        return $pdf->download('laporan_rkas_' . date('Ymd_His') . '.pdf');
    }

    private function buildKmQuery(Request $request): Builder
    {
        $query = TrPenerimaan::query()
            ->with(['refPenerimaan', 'sumberDana', 'penerima']);

        $query->whereNotNull('NIP_PENERIMA');

        if ($request->filled('id_ref_dana')) {
            $query->where('ID_REF_DANA', $request->input('id_ref_dana'));
        }

        if ($request->filled('tanggal_mulai')) {
            $query->whereDate('TANGGAL_TR_PENERIMAAN', '>=', $request->input('tanggal_mulai'));
        }

        if ($request->filled('tanggal_selesai')) {
            $query->whereDate('TANGGAL_TR_PENERIMAAN', '<=', $request->input('tanggal_selesai'));
        }

        if ($request->filled('search')) {
            $search = '%' . $request->input('search') . '%';
            $query->where(function ($q) use ($search) {
                $q->where('DESKRIPSI_TR_PENERIMAAN', 'like', $search)
                    ->orWhereHas('refPenerimaan', function ($nested) use ($search) {
                        $nested->where('DESKRIPSI_REF_PENERIMAAN', 'like', $search);
                    })
                    ->orWhereHas('sumberDana', function ($nested) use ($search) {
                        $nested->where('DESKRIPSI_SUMBER_DANA', 'like', $search);
                    });
            });
        }

        $sortDir = strtolower($request->input('sort_dir', 'desc')) === 'asc' ? 'asc' : 'desc';
        $sortBy = $request->input('sort_by', 'tanggal');

        $sortMap = [
            'id' => 'ID_TR_PENERIMAAN',
            'tanggal' => 'TANGGAL_TR_PENERIMAAN',
            'jumlah' => 'JUMLAH_TR_PENERIMAAN',
        ];

        $query->orderBy($sortMap[$sortBy] ?? 'TANGGAL_TR_PENERIMAAN', $sortDir);

        return $query;
    }

    private function buildKkQuery(Request $request): Builder
    {
        $query = FpdAnggaran::query()
            ->with([
                'programKerja.tahunAnggaran',
                'validator',
            ]);

        // Only show validated FPDs (pengeluaran that have been approved)
        $query->whereNotNull('NIP_VALIDATOR_FPD');

        // Filter: active program kerja only
        $query->whereHas('programKerja', function ($q) {
            $q->where(function ($sq) {
                $sq->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
            });
        });

        if ($request->filled('id_program_kerja')) {
            $query->where('ID_PROGRAM_KERJA', $request->input('id_program_kerja'));
        }

        if ($request->filled('id_ta_anggaran')) {
            $idTa = $request->input('id_ta_anggaran');
            $query->whereHas('programKerja', function ($nested) use ($idTa) {
                $nested->where('ID_TA_ANGGARAN', $idTa);
            });
        }

        if ($request->filled('tanggal_mulai')) {
            $query->whereDate('TGL_FPD', '>=', $request->input('tanggal_mulai'));
        }

        if ($request->filled('tanggal_selesai')) {
            $query->whereDate('TGL_FPD', '<=', $request->input('tanggal_selesai'));
        }

        if ($request->filled('search')) {
            $search = '%' . $request->input('search') . '%';
            $query->where(function ($q) use ($search) {
                $q->whereHas('programKerja', function ($nested) use ($search) {
                    $nested->where('PROGRAM_KERJA', 'like', $search);
                });
            });
        }

        $sortDir = strtolower($request->input('sort_dir', 'desc')) === 'asc' ? 'asc' : 'desc';
        $sortBy = $request->input('sort_by', 'tanggal');

        $sortMap = [
            'id' => 'ID_FPD',
            'tanggal' => 'TGL_FPD',
            'nominal' => 'NOMINAL_FPD',
        ];

        $query->orderBy($sortMap[$sortBy] ?? 'TGL_FPD', $sortDir)
            ->orderByDesc('ID_FPD');

        return $query;
    }

    private function buildRkasQuery(Request $request): Builder
    {
        $query = DtlProgramKerja::query()
            ->with([
                'programKerja.kegiatan',
                'programKerja.coa',
                'programKerja.tahunAnggaran',
                'sumberDana',
            ]);

        $query->whereHas('programKerja.fpdAnggarans', function ($nested) {
            $nested->whereNotNull('NIP_VALIDATOR_FPD')
                ->whereHas('validator.currentJabatan', function ($jabatan) {
                    $jabatan->where('ID_JABATAN', 1);
                });
        });

        if ($request->filled('id_ref_dana')) {
            $query->where('ID_REF_DANA', $request->input('id_ref_dana'));
        }

        if ($request->filled('id_ta_anggaran')) {
            $idTa = $request->input('id_ta_anggaran');
            $query->whereHas('programKerja', function ($nested) use ($idTa) {
                $nested->where('ID_TA_ANGGARAN', $idTa);
            });
        }

        if ($request->filled('search')) {
            $search = '%' . $request->input('search') . '%';
            $query->where(function ($q) use ($search) {
                $q->whereHas('programKerja', function ($nested) use ($search) {
                    $nested->where('PROGRAM_KERJA', 'like', $search);
                })
                    ->orWhereHas('programKerja.kegiatan', function ($nested) use ($search) {
                        $nested->where('DESKRIPSI_KEGIATAN', 'like', $search);
                    })
                    ->orWhereHas('programKerja.coa', function ($nested) use ($search) {
                        $nested->where('DESKRIPSI_COA', 'like', $search)
                            ->orWhere('KODE_COA', 'like', $search);
                    });
            });
        }

        $sortDir = strtolower($request->input('sort_dir', 'desc')) === 'asc' ? 'asc' : 'desc';
        $sortBy = $request->input('sort_by', 'total');

        $sortMap = [
            'id' => 'ID_DT_PROGKER',
            'total' => 'NOMINAL',
            'qty' => 'QTY',
            'harga' => 'HARGA_SATUAN',
            'volume' => 'VOLUME',
        ];

        $query->orderBy($sortMap[$sortBy] ?? 'NOMINAL', $sortDir)
            ->orderByDesc('ID_DT_PROGKER');

        return $query;
    }

    // ==========================================
    // LAPORAN KAS UMUM (Tunai + Bank)
    // ==========================================

    public function laporanKasUmum(Request $request)
    {
        $perPage = $this->getPerPage($request);

        // Kas Masuk: Penerimaan + Pembayaran Siswa Terverifikasi
        $totalKasMasukPenerimaan = (float) $this->buildKmQuery($request)->sum('JUMLAH_TR_PENERIMAAN');
        $totalKasMasukSiswa = (float) TrPembayaran::whereNotNull('NIP_VALIDATOR_PEMBAYARAN')->sum('JUMLAH_BAYAR');
        $totalKasMasuk = $totalKasMasukPenerimaan + $totalKasMasukSiswa;

        // Kas Keluar: FPD Terverifikasi (Tunai: non-bank, Bank: GIRO/TRANSFER)
        $totalKasKeluar = (float) FpdAnggaran::whereNotNull('NIP_VALIDATOR_FPD')->sum('NOMINAL_FPD');

        // Saldo: Kas Masuk - Kas Keluar
        $saldo = $totalKasMasuk - $totalKasKeluar;

        // Baris data gabungan untuk tabel
        $paginatedFpd = $this->buildKasUmumFpdQuery($request)->paginate($perPage);
        $response = $this->paginated(
            LaporanKasUmumResource::collection($paginatedFpd)->resolve(),
            $paginatedFpd
        );
        $data = $response->getData(true);
        $data['summary'] = [
            'total_kas_masuk'              => $totalKasMasuk,
            'total_kas_masuk_penerimaan'   => $totalKasMasukPenerimaan,
            'total_kas_masuk_siswa'        => $totalKasMasukSiswa,
            'total_kas_keluar'             => $totalKasKeluar,
            'saldo'                        => $saldo,
        ];

        return ApiResponse::success($data, 'Success', $response->status());
    }

    public function laporanKasUmumExportExcel(Request $request)
    {
        $rows = $this->buildKasUmumFpdQuery($request)->get();
        return Excel::download(
            new LaporanKasUmumExport($rows),
            'laporan_kas_umum_' . date('Ymd_His') . '.xlsx'
        );
    }

    public function laporanKasUmumExportPdf(Request $request)
    {
        $rows = $this->buildKasUmumFpdQuery($request)->get();
        $pdf = Pdf::loadView('exports.laporan_kas_umum_pdf', ['dataList' => $rows])
            ->setPaper('a4', 'landscape');
        return $pdf->download('laporan_kas_umum_' . date('Ymd_His') . '.pdf');
    }

    private function buildKasUmumFpdQuery(Request $request): Builder
    {
        $query = FpdAnggaran::query()
            ->with(['programKerja', 'validator']);

        $query->whereNotNull('NIP_VALIDATOR_FPD');

        if ($request->filled('tanggal_mulai')) {
            $query->whereDate('TGL_FPD', '>=', $request->input('tanggal_mulai'));
        }
        if ($request->filled('tanggal_selesai')) {
            $query->whereDate('TGL_FPD', '<=', $request->input('tanggal_selesai'));
        }
        if ($request->filled('id_program_kerja')) {
            $query->where('ID_PROGRAM_KERJA', $request->input('id_program_kerja'));
        }
        if ($request->filled('search')) {
            $search = '%' . $request->input('search') . '%';
            $query->where(function ($q) use ($search) {
                $q->whereHas('programKerja', fn ($n) => $n->where('PROGRAM_KERJA', 'like', $search));
            });
        }

        $sortDir = strtolower($request->input('sort_dir', 'desc')) === 'asc' ? 'asc' : 'desc';
        $sortBy = $request->input('sort_by', 'tanggal');
        $sortMap = [
            'tanggal'  => 'TGL_FPD',
            'nominal'  => 'NOMINAL_FPD',
            'id'       => 'ID_FPD',
        ];
        $query->orderBy($sortMap[$sortBy] ?? 'TGL_FPD', $sortDir)
            ->orderByDesc('ID_FPD');

        return $query;
    }
}
