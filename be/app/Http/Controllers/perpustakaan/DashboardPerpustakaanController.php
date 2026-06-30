<?php

namespace App\Http\Controllers\perpustakaan;

use App\Http\Controllers\Controller;
use App\Models\CpKoleksi;
use App\Models\Kelas;
use App\Models\MstKoleksiBuku;
use App\Models\RefKoleksi;
use App\Models\Siswa;
use App\Models\SiswaKelas;
use App\Models\TrBooking;
use App\Models\TrKunjunganPerpus;
use App\Models\TrPeminjaman;
use App\Responses\ApiResponse;
use App\Support\PerpustakaanReportSigner;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class DashboardPerpustakaanController extends Controller
{
    private const TIMEZONE = 'Asia/Jakarta';

    public function index(Request $request): JsonResponse
    {
        $period = $this->resolvePeriod($request);
        $hariIni = Carbon::now(self::TIMEZONE)->toDateString();

        return ApiResponse::success([
            'summary' => [
                'total_buku' => MstKoleksiBuku::query()->where('IS_DELETE', false)->count(),
                'pengunjung_hari_ini' => TrKunjunganPerpus::query()
                    ->whereDate('START_KUNJUNGAN', $hariIni)
                    ->count(),
                'buku_dipinjam' => TrPeminjaman::query()->activeCirculation()->count(),
                'total_anggota' => Siswa::query()->count(),
                'buku_terlambat' => $this->overdueLoanQuery()->count(),
                'buku_belum_dikembalikan' => TrPeminjaman::query()
                    ->activeCirculation()
                    ->whereNull('TGL_KEMBALI')
                    ->count(),
                'booking_buku' => $this->openBookingQuery()->count(),
                'presensi_hari_ini' => TrKunjunganPerpus::query()
                    ->whereDate('START_KUNJUNGAN', $hariIni)
                    ->whereNotNull('END_KUNJUNGAN')
                    ->count(),
            ],
            'rekap_bulanan' => $this->monthlyRecap($period),
            'buku_populer' => $this->popularBooks($period, 5),
            'siswa_terajin' => $this->topBorrowers($period, 5),
            'tahun' => $period['tahun'],
            'periode' => [
                'label' => $period['label'],
                'mode' => $period['mode'],
                'start_date' => $period['start']?->toDateString(),
                'end_date' => $period['end']?->toDateString(),
            ],
        ], 'Dashboard perpustakaan berhasil diambil.');
    }

    public function laporan(Request $request, string $jenis): Response|JsonResponse
    {
        $validated = $request->validate([
            'tahun' => ['nullable', 'integer', 'min:2000', 'max:2100'],
            'bulan' => ['nullable', 'integer', 'between:1,12'],
        ]);

        $tahun = (int) ($validated['tahun'] ?? Carbon::now(self::TIMEZONE)->year);
        $bulan = (int) ($validated['bulan'] ?? Carbon::now(self::TIMEZONE)->month);
        $period = $this->resolvePeriod($request);

        return match ($jenis) {
            'koleksi-buku' => $this->laporanKoleksiBuku($tahun),
            'peminjaman-bulanan' => $this->laporanPeminjamanBulanan($period),
            'buku-populer' => $this->laporanBukuPopuler($period),
            'siswa-terajin' => $this->laporanSiswaTerajin($period),
            'kategori-populer' => $this->laporanKategoriPopuler($tahun),
            'kunjungan-bulanan' => $this->laporanKunjunganBulanan($bulan, $tahun),
            default => ApiResponse::notFound('Jenis laporan dashboard tidak ditemukan.'),
        };
    }

    private function monthlyRecap(array $period): array
    {
        if ($period['mode'] === 'all') {
            $visits = TrKunjunganPerpus::query()
                ->selectRaw('MONTH(START_KUNJUNGAN) as bulan, COUNT(*) as total')
                ->groupBy('bulan')
                ->pluck('total', 'bulan');

            $loans = TrPeminjaman::query()
                ->selectRaw('MONTH(TGL_PINJAM) as bulan, COUNT(*) as total')
                ->excludeNonCirculation()
                ->groupBy('bulan')
                ->pluck('total', 'bulan');

            return collect(range(1, 12))->map(fn (int $month) => [
                'bulan' => Carbon::create(2000, $month, 1)->locale('id')->translatedFormat('M'),
                'pengunjung' => (int) ($visits[$month] ?? 0),
                'buku_dipinjam' => (int) ($loans[$month] ?? 0),
            ])->all();
        }

        $visits = TrKunjunganPerpus::query()
            ->selectRaw('YEAR(START_KUNJUNGAN) as tahun, MONTH(START_KUNJUNGAN) as bulan, COUNT(*) as total')
            ->whereBetween('START_KUNJUNGAN', [$period['start'], $period['end']])
            ->groupBy('tahun', 'bulan')
            ->get()
            ->keyBy(fn ($row) => $row->tahun.'-'.str_pad((string) $row->bulan, 2, '0', STR_PAD_LEFT));

        $loans = TrPeminjaman::query()
            ->selectRaw('YEAR(TGL_PINJAM) as tahun, MONTH(TGL_PINJAM) as bulan, COUNT(*) as total')
            ->excludeNonCirculation()
            ->whereBetween('TGL_PINJAM', [$period['start'], $period['end']])
            ->groupBy('tahun', 'bulan')
            ->get()
            ->keyBy(fn ($row) => $row->tahun.'-'.str_pad((string) $row->bulan, 2, '0', STR_PAD_LEFT));

        $months = [];
        $cursor = $period['start']->copy()->startOfMonth();
        $end = $period['end']->copy()->startOfMonth();

        while ($cursor->lte($end)) {
            $key = $cursor->format('Y-m');
            $months[] = [
                'bulan' => $cursor->locale('id')->translatedFormat('M'),
                'pengunjung' => (int) ($visits[$key]->total ?? 0),
                'buku_dipinjam' => (int) ($loans[$key]->total ?? 0),
            ];
            $cursor->addMonth();
        }

        return $months;
    }

    private function popularBooks(array $period, int $limit = 10)
    {
        $copyTable = (new CpKoleksi)->getTable();
        $loanTable = (new TrPeminjaman)->getTable();
        $bookTable = (new MstKoleksiBuku)->getTable();

        return DB::table($loanTable)
            ->join($copyTable, "{$loanTable}.ID_CP_KOLEKSI", '=', "{$copyTable}.ID_CP_KOLEKSI")
            ->join($bookTable, "{$copyTable}.ISBN", '=', "{$bookTable}.ISBN")
            ->when(
                $period['mode'] !== 'all',
                fn ($query) => $query->whereBetween("{$loanTable}.TGL_PINJAM", [$period['start'], $period['end']])
            )
            ->where(function ($query) use ($loanTable) {
                $query
                    ->whereNull("{$loanTable}.STATUS_PEMINJAMAN")
                    ->orWhereRaw(
                        "LOWER(TRIM({$loanTable}.STATUS_PEMINJAMAN)) NOT IN (".implode(', ', array_fill(0, count(TrPeminjaman::NON_CIRCULATION_STATUSES), '?')).")",
                        TrPeminjaman::NON_CIRCULATION_STATUSES
                    );
            })
            ->selectRaw("{$bookTable}.ISBN as isbn, {$bookTable}.JUDUL_KOLEKSI as judul, COUNT(*) as total_peminjaman")
            ->groupBy("{$bookTable}.ISBN", "{$bookTable}.JUDUL_KOLEKSI")
            ->orderByDesc('total_peminjaman')
            ->limit($limit)
            ->get();
    }

    private function topBorrowers(array $period, int $limit = 10)
    {
        $loanTable = (new TrPeminjaman)->getTable();
        $studentTable = (new Siswa)->getTable();
        $studentClassTable = (new SiswaKelas)->getTable();
        $classTable = (new Kelas)->getTable();

        return DB::table($loanTable)
            ->join($studentTable, "{$loanTable}.ID_SISWA_TETAP", '=', "{$studentTable}.ID_SISWA_TETAP")
            ->leftJoin($studentClassTable, "{$studentTable}.ID_SISWA_TETAP", '=', "{$studentClassTable}.ID_SISWA_TETAP")
            ->leftJoin($classTable, "{$studentClassTable}.ID_KELAS", '=', "{$classTable}.ID_KELAS")
            ->when(
                $period['mode'] !== 'all',
                fn ($query) => $query->whereBetween("{$loanTable}.TGL_PINJAM", [$period['start'], $period['end']])
            )
            ->where(function ($query) use ($loanTable) {
                $query
                    ->whereNull("{$loanTable}.STATUS_PEMINJAMAN")
                    ->orWhereRaw(
                        "LOWER(TRIM({$loanTable}.STATUS_PEMINJAMAN)) NOT IN (".implode(', ', array_fill(0, count(TrPeminjaman::NON_CIRCULATION_STATUSES), '?')).")",
                        TrPeminjaman::NON_CIRCULATION_STATUSES
                    );
            })
            ->selectRaw(
                "{$studentTable}.ID_SISWA_TETAP, {$studentTable}.NAMA_SISWA_TETAP, {$studentTable}.NISN_SISWA, ".
                "MAX({$classTable}.KODE_KELAS) as kode_kelas, COUNT(*) as total_peminjaman"
            )
            ->groupBy("{$studentTable}.ID_SISWA_TETAP", "{$studentTable}.NAMA_SISWA_TETAP", "{$studentTable}.NISN_SISWA")
            ->orderByDesc('total_peminjaman')
            ->limit($limit)
            ->get();
    }

    private function laporanBukuPopuler(array $period): Response
    {
        $pdf = Pdf::loadView('exports.perpustakaan.buku_paling_sering_dipinjam', array_merge([
            'data' => $this->popularBooks($period, 5),
            'tahunAjaran' => $this->tahunAjaran(Carbon::create($period['tahun'], 7, 1)),
            'periodeTeks' => $period['label'],
        ], PerpustakaanReportSigner::viewData()))->setPaper('a4', 'portrait');

        return $pdf->download('laporan-buku-populer-'.now()->format('Y-m-d').'.pdf');
    }

    private function laporanKoleksiBuku(int $tahun): Response
    {
        $books = MstKoleksiBuku::query()
            ->where('IS_DELETE', false)
            ->orderBy('JUDUL_KOLEKSI')
            ->get();

        $rows = $books->values()->map(fn (MstKoleksiBuku $book, int $index) => [
            'no' => $index + 1,
            'no_kode' => '-',
            'judul' => $book->JUDUL_KOLEKSI ?? '-',
            'pengarang' => $book->PENGARANG ?? '-',
            'penerbit_tahun' => trim(implode(', ', array_filter([
                $book->PENERBIT ?? null,
                $book->TAHUN ?? null,
            ], fn ($value) => trim((string) $value) !== ''))) ?: '-',
            'tanggal_masuk' => $book->TGL_MASUK_KOLEKSI
                ? Carbon::parse($book->TGL_MASUK_KOLEKSI)->translatedFormat('d M Y')
                : '-',
            'jumlah_eksemplar' => (string) ($book->JUMLAH_EKSEMPLAR ?? '-'),
            'isbn' => $book->ISBN ?? '-',
            'rak' => $book->NO_RAK_BUKU ?? '-',
            'keterangan' => $book->KETERANGAN_BUKU ?? '-',
        ]);

        $pdf = Pdf::loadView('exports.perpustakaan.koleksi_buku_pdf', [
            'rows' => $rows,
            'tanggalExport' => Carbon::now(self::TIMEZONE)->locale('id')->translatedFormat('d F Y H:i'),
            'filters' => ['tahun' => $tahun],
        ])->setPaper('a4', 'landscape');

        return $pdf->download("laporan-koleksi-buku-{$tahun}.pdf");
    }

    private function laporanPeminjamanBulanan(array $period): Response
    {
        $data = [];

        if ($period['mode'] === 'all') {
            $totals = TrPeminjaman::query()
                ->selectRaw('MONTH(TGL_PINJAM) as bulan_num, COUNT(*) as jumlah')
                ->excludeNonCirculation()
                ->groupBy('bulan_num')
                ->pluck('jumlah', 'bulan_num');

            $data = collect(range(1, 12))->map(fn (int $bulan) => [
                'no' => $bulan,
                'bulan' => Carbon::create(2000, $bulan, 1)->locale('id')->translatedFormat('F'),
                'jumlah' => (int) ($totals[$bulan] ?? 0),
            ])->all();
        } else {
            $totals = TrPeminjaman::query()
                ->selectRaw('YEAR(TGL_PINJAM) as tahun_num, MONTH(TGL_PINJAM) as bulan_num, COUNT(*) as jumlah')
                ->excludeNonCirculation()
                ->whereBetween('TGL_PINJAM', [$period['start'], $period['end']])
                ->groupBy('tahun_num', 'bulan_num')
                ->get()
                ->keyBy(fn ($row) => $row->tahun_num.'-'.str_pad((string) $row->bulan_num, 2, '0', STR_PAD_LEFT));
            $cursor = $period['start']->copy()->startOfMonth();
            $end = $period['end']->copy()->startOfMonth();
            $index = 1;

            while ($cursor->lte($end)) {
                $key = $cursor->format('Y-m');
                $data[] = [
                    'no' => $index,
                    'bulan' => $cursor->locale('id')->translatedFormat('F Y'),
                    'jumlah' => (int) ($totals[$key]->jumlah ?? 0),
                ];
                $cursor->addMonth();
                $index++;
            }
        }

        $pdf = Pdf::loadView('exports.perpustakaan.statistik_peminjaman_bulanan', array_merge([
            'data' => $data,
            'periodeTeks' => $period['label'],
            'tahunAjaran' => $this->tahunAjaran(Carbon::create($period['tahun'], 7, 1)),
        ], PerpustakaanReportSigner::viewData()))->setPaper('a4', 'portrait');

        return $pdf->download('laporan-statistik-peminjaman-bulanan-'.now()->format('Y-m-d').'.pdf');
    }

    private function laporanSiswaTerajin(array $period): Response
    {
        $pdf = Pdf::loadView('exports.perpustakaan.siswa_terajin_meminjam', array_merge([
            'data' => $this->topBorrowers($period, 25),
            'tahunAjaran' => $this->tahunAjaran(Carbon::create($period['tahun'], 7, 1)),
            'periodePenilaian' => $period['label'],
            'semester' => $period['label'],
        ], PerpustakaanReportSigner::viewData()))->setPaper('a4', 'portrait');

        return $pdf->download('laporan-siswa-terajin-'.now()->format('Y-m-d').'.pdf');
    }

    private function laporanKategoriPopuler(int $tahun): Response
    {
        $copyTable = (new CpKoleksi)->getTable();
        $loanTable = (new TrPeminjaman)->getTable();
        $relationTable = 'relation_1116';
        $categoryTable = (new RefKoleksi)->getTable();

        $rows = DB::table($loanTable)
            ->join($copyTable, "{$loanTable}.ID_CP_KOLEKSI", '=', "{$copyTable}.ID_CP_KOLEKSI")
            ->join($relationTable, "{$copyTable}.ISBN", '=', "{$relationTable}.ISBN")
            ->join($categoryTable, "{$relationTable}.ID_REF_KOLEKSI", '=', "{$categoryTable}.ID_REF_KOLEKSI")
            ->whereYear("{$loanTable}.TGL_PINJAM", $tahun)
            ->where(function ($query) use ($loanTable) {
                $query
                    ->whereNull("{$loanTable}.STATUS_PEMINJAMAN")
                    ->orWhereRaw(
                        "LOWER(TRIM({$loanTable}.STATUS_PEMINJAMAN)) NOT IN (".implode(', ', array_fill(0, count(TrPeminjaman::NON_CIRCULATION_STATUSES), '?')).")",
                        TrPeminjaman::NON_CIRCULATION_STATUSES
                    );
            })
            ->selectRaw("{$categoryTable}.DESKRIPSI_KATEGORI as nama, COUNT(*) as total")
            ->groupBy("{$categoryTable}.ID_REF_KOLEKSI", "{$categoryTable}.DESKRIPSI_KATEGORI")
            ->orderByDesc('total')
            ->get();

        $total = max(1, (int) $rows->sum('total'));
        $data = $rows->map(fn ($row) => [
            'nama' => $row->nama ?? '-',
            'persentase' => round(((int) $row->total / $total) * 100, 2),
        ])->all();

        $pdf = Pdf::loadView('exports.perpustakaan.kategori_buku_sering_dipinjam', array_merge([
            'data' => $data,
            'totalPersen' => $rows->isEmpty() ? 0 : 100,
            'tahunAjaran' => $this->tahunAjaran(Carbon::create($tahun, 7, 1)),
            'periodeTeks' => "Tahun {$tahun}",
        ], PerpustakaanReportSigner::viewData()))->setPaper('a4', 'portrait');

        return $pdf->download("laporan-kategori-populer-{$tahun}.pdf");
    }

    private function laporanKunjunganBulanan(int $bulan, int $tahun): Response
    {
        $tanggal = Carbon::create($tahun, $bulan, 1, 0, 0, 0, self::TIMEZONE);
        $data = TrKunjunganPerpus::query()
            ->selectRaw('DATE(START_KUNJUNGAN) as tanggal, COUNT(*) as total_kunjungan')
            ->whereBetween('START_KUNJUNGAN', [$tanggal->copy()->startOfMonth(), $tanggal->copy()->endOfMonth()])
            ->groupBy('tanggal')
            ->orderBy('tanggal')
            ->get();

        $pdf = Pdf::loadView('exports.perpustakaan.statistik_kunjungan_bulanan', array_merge([
            'data' => $data,
            'periode' => $tanggal->locale('id')->translatedFormat('F Y'),
        ], PerpustakaanReportSigner::viewData()))->setPaper('a4', 'portrait');

        return $pdf->download("laporan-kunjungan-bulanan-{$tahun}-".str_pad((string) $bulan, 2, '0', STR_PAD_LEFT).'.pdf');
    }

    private function resolvePeriod(Request $request): array
    {
        $rawTahun = $request->query('tahun');
        $tahun = (int) ($rawTahun ?: Carbon::now(self::TIMEZONE)->year);
        $tahun = $tahun >= 2000 && $tahun <= 2100 ? $tahun : Carbon::now(self::TIMEZONE)->year;

        if ($rawTahun === null || $rawTahun === '') {
            return $this->allPeriod($tahun);
        }

        return $this->calendarPeriod($tahun);
    }

    private function allPeriod(int $fallbackYear): array
    {
        return [
            'mode' => 'all',
            'tahun' => $fallbackYear,
            'label' => 'Semua tahun',
            'start' => null,
            'end' => null,
        ];
    }

    private function calendarPeriod(int $tahun): array
    {
        return [
            'mode' => 'tahun',
            'tahun' => $tahun,
            'label' => "Tahun {$tahun}",
            'start' => Carbon::create($tahun, 1, 1, 0, 0, 0, self::TIMEZONE)->startOfDay(),
            'end' => Carbon::create($tahun, 12, 31, 23, 59, 59, self::TIMEZONE)->endOfDay(),
        ];
    }

    private function overdueLoanQuery()
    {
        return TrPeminjaman::query()
            ->activeCirculation()
            ->whereDate('TGL_HARUS_KEMBALI', '<', Carbon::now(self::TIMEZONE)->toDateString());
    }

    private function openBookingQuery()
    {
        return TrBooking::query()->whereRaw(
            "LOWER(TRIM(STATUS_BOOKING)) IN ('menunggu', 'booked', 'booking', 'siap diambil')"
        );
    }

    private function tahunAjaran(Carbon $tanggal): string
    {
        return $tanggal->month >= 7
            ? $tanggal->year.'/'.($tanggal->year + 1)
            : ($tanggal->year - 1).'/'.$tanggal->year;
    }
}
