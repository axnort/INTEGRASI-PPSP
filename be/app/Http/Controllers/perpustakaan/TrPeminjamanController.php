<?php

namespace App\Http\Controllers\perpustakaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\perpustakaan\IndexPeminjamanRequest;
use App\Http\Requests\perpustakaan\StorePeminjamanRequest;
use App\Http\Requests\perpustakaan\UpdatePeminjamanRequest;
use App\Http\Resources\perpustakaan\TrPeminjamanCollection;
use App\Http\Resources\perpustakaan\TrPeminjamanResource;
use App\Models\CpKoleksi;
use App\Models\Kelas;
use App\Models\SiswaKelas;
use App\Models\TrBooking;
use App\Models\TrPeminjaman;
use App\Models\TrPemusnahanBuku;
use App\Responses\ApiResponse;
use App\Support\PerpustakaanReportSigner;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class TrPeminjamanController extends Controller
{
    public function index(IndexPeminjamanRequest $request): JsonResponse
    {
        $this->syncOverdueLoans();

        $query = $this->loanQuery();

        if ($request->filled('tanggal')) {
            $query->whereDate('TGL_PINJAM', $request->validated('tanggal'));
        }

        if ($request->filled('status_peminjaman')) {
            $query->where('STATUS_PEMINJAMAN', $request->validated('status_peminjaman'));
        }

        if ($request->filled('id_siswa_tetap')) {
            $query->where('ID_SISWA_TETAP', $request->validated('id_siswa_tetap'));
        }

        if ($request->filled('search')) {
            $search = $request->validated('search');

            $query->where(function (Builder $query) use ($search) {
                $query
                    ->where('KETERANGAN_PEMINJAMAN', 'like', "%{$search}%")
                    ->orWhere('STATUS_PEMINJAMAN', 'like', "%{$search}%")
                    ->orWhereHas('mstSiswa', function (Builder $query) use ($search) {
                        $query
                            ->where('NAMA_SISWA_TETAP', 'like', "%{$search}%")
                            ->orWhere('NISN_SISWA', 'like', "%{$search}%");
                    })
                    ->orWhereHas('karyawan', function (Builder $query) use ($search) {
                        $query
                            ->where('NAMA_KARYAWAN', 'like', "%{$search}%")
                            ->orWhere('NIP_KARYAWAN', 'like', "%{$search}%");
                    })
                    ->orWhereHas('cpKoleksi.mstKoleksiBuku', function (Builder $query) use ($search) {
                        $query->where('JUDUL_KOLEKSI', 'like', "%{$search}%");
                    })
                    ->orWhereHas('cpKoleksi.mstKoleksiLaporan.pklSiswa', function (Builder $query) use ($search) {
                        $query->where('JUDUL_LAPORAN_PKL', 'like', "%{$search}%");
                    });
            });
        }

        $peminjaman = $query->orderByDesc('ID_PEMINJAMAN')->get();

        if ($peminjaman->isEmpty()) {
            return ApiResponse::notFound('Data peminjaman tidak ditemukan.');
        }

        return ApiResponse::success(
            new TrPeminjamanCollection($peminjaman),
            'Data peminjaman berhasil diambil.'
        );
    }

    public function show(int $id): JsonResponse
    {
        $this->syncOverdueLoans();

        $peminjaman = $this->findLoan($id);

        if (! $peminjaman) {
            return ApiResponse::notFound('Data peminjaman tidak ditemukan.');
        }

        return ApiResponse::success(
            new TrPeminjamanResource($peminjaman),
            'Detail peminjaman berhasil diambil.'
        );
    }

    public function store(StorePeminjamanRequest $request): JsonResponse
    {
        $data = $request->validated();

        return DB::transaction(function () use ($data) {
            $koleksi = CpKoleksi::query()
                ->with(['mstKoleksiBuku', 'mstKoleksiLaporan'])
                ->lockForUpdate()
                ->find($data['ID_CP_KOLEKSI']);

            if (! $koleksi) {
                return ApiResponse::notFound('Koleksi tidak ditemukan.');
            }

            if ($this->masterIsInactive($koleksi)) {
                return ApiResponse::error('Koleksi tidak aktif dan tidak dapat dipinjam.', 422);
            }

            $booking = $this->openBookingQuery()
                ->where('ID_CP_KOLEKSI', $koleksi->ID_CP_KOLEKSI)
                ->lockForUpdate()
                ->latest('ID_TR_BOOKING')
                ->first();

            $statusKoleksi = strtolower(trim((string) $koleksi->STATUS_BUKU));
            $bookingBelongsToBorrower = $booking
                && ! empty($data['ID_SISWA_TETAP'])
                && (int) $booking->ID_SISWA_TETAP === (int) $data['ID_SISWA_TETAP'];

            if ($booking && ! $bookingBelongsToBorrower) {
                return ApiResponse::error('Koleksi sedang dibooking anggota lain dan tidak dapat dipinjam.', 409);
            }

            if ($statusKoleksi === 'dibooking' && ! $bookingBelongsToBorrower) {
                return ApiResponse::error('Koleksi sedang dibooking dan tidak dapat dipinjam oleh anggota ini.', 409);
            }

            if (in_array($statusKoleksi, ['rusak', 'hilang'], true)) {
                return ApiResponse::error('Koleksi berstatus '.ucfirst($statusKoleksi).' dan tidak dapat dipinjam.', 422);
            }

            if ($statusKoleksi !== 'tersedia' && ! $bookingBelongsToBorrower) {
                return ApiResponse::error('Koleksi sedang tidak tersedia.', 422);
            }

            $hasActiveLoan = TrPeminjaman::query()
                ->where('ID_CP_KOLEKSI', $koleksi->ID_CP_KOLEKSI)
                ->activeCirculation()
                ->lockForUpdate()
                ->exists();

            if ($hasActiveLoan) {
                return ApiResponse::error('Koleksi sedang dipinjam.', 422);
            }

            $data['ID_PEMINJAMAN'] = $this->nextId(TrPeminjaman::query(), 'ID_PEMINJAMAN');
            $data['TGL_PINJAM'] ??= now();
            $data['STATUS_PEMINJAMAN'] ??= 'Dipinjam';

            $peminjaman = TrPeminjaman::query()->create($data);

            if ($bookingBelongsToBorrower) {
                $booking->update([
                    'STATUS_BOOKING' => 'Diambil',
                    'WAKTU_AMBIL' => $data['TGL_PINJAM'],
                ]);
            }

            $koleksi->update(['STATUS_BUKU' => 'Dipinjam']);

            return ApiResponse::success(
                new TrPeminjamanResource($this->findLoan($peminjaman->ID_PEMINJAMAN)),
                'Peminjaman berhasil ditambahkan.',
                201
            );
        });
    }

    public function update(UpdatePeminjamanRequest $request, int $id): JsonResponse
    {
        $data = $request->validated();

        return DB::transaction(function () use ($data, $id) {
            $peminjaman = TrPeminjaman::query()->lockForUpdate()->find($id);

            if (! $peminjaman) {
                return ApiResponse::notFound('Data peminjaman tidak ditemukan.');
            }

            if ($this->hasActiveDestruction((int) $peminjaman->ID_CP_KOLEKSI)) {
                return ApiResponse::error(
                    'Data peminjaman tidak dapat diubah karena koleksi sudah masuk pemusnahan.',
                    409
                );
            }

            $tanggalPinjam = Carbon::parse($peminjaman->TGL_PINJAM);

            if (
                isset($data['TGL_HARUS_KEMBALI'])
                && Carbon::parse($data['TGL_HARUS_KEMBALI'])->lt($tanggalPinjam)
            ) {
                return ApiResponse::error(
                    'Tanggal harus kembali tidak boleh sebelum tanggal pinjam.',
                    422
                );
            }

            if (
                isset($data['TGL_KEMBALI'])
                && Carbon::parse($data['TGL_KEMBALI'])->lt($tanggalPinjam)
            ) {
                return ApiResponse::error(
                    'Tanggal kembali tidak boleh sebelum tanggal pinjam.',
                    422
                );
            }

            if (array_key_exists('TGL_KEMBALI', $data) && $data['TGL_KEMBALI']) {
                $data['STATUS_PEMINJAMAN'] = Carbon::parse($data['TGL_KEMBALI'])
                    ->gt(Carbon::parse($peminjaman->TGL_HARUS_KEMBALI))
                        ? 'Terlambat'
                        : 'Dikembalikan';
            } elseif (
                isset($data['TGL_HARUS_KEMBALI'])
                && Carbon::parse($data['TGL_HARUS_KEMBALI'])
                    ->notEqualTo(Carbon::parse($peminjaman->TGL_HARUS_KEMBALI))
            ) {
                if (Carbon::parse($data['TGL_HARUS_KEMBALI'])->lt(today())) {
                    $data['STATUS_PEMINJAMAN'] = 'Terlambat';
                } elseif (($data['STATUS_PEMINJAMAN'] ?? null) !== 'Diperpanjang') {
                    unset($data['STATUS_PEMINJAMAN']);
                }
            }

            if ($this->willBecomeActiveLoan($peminjaman, $data)) {
                if ($this->hasNewerLoanHistory($peminjaman)) {
                    return ApiResponse::error(
                        'Pengembalian tidak dapat dibatalkan karena koleksi sudah memiliki peminjaman setelah transaksi ini.',
                        409
                    );
                }

                if ($this->hasOtherActiveLoan($peminjaman)) {
                    return ApiResponse::error(
                        'Pengembalian tidak dapat dibatalkan karena koleksi sedang dipinjam pada transaksi lain.',
                        409
                    );
                }
            }

            $peminjaman->update($data);
            $this->syncCopyStatus((int) $peminjaman->ID_CP_KOLEKSI);

            return ApiResponse::success(
                new TrPeminjamanResource($this->findLoan($id)),
                'Data peminjaman berhasil diperbarui.'
            );
        });
    }

    public function destroy(int $id): JsonResponse
    {
        return DB::transaction(function () use ($id) {
            $peminjaman = TrPeminjaman::query()->lockForUpdate()->find($id);

            if (! $peminjaman) {
                return ApiResponse::notFound('Data peminjaman tidak ditemukan.');
            }

            if ($peminjaman->TGL_KEMBALI) {
                return ApiResponse::error('Peminjaman yang sudah dikembalikan tidak dapat dibatalkan.', 422);
            }

            if ($this->hasActiveDestruction((int) $peminjaman->ID_CP_KOLEKSI)) {
                return ApiResponse::error(
                    'Peminjaman tidak dapat dibatalkan karena koleksi sudah masuk pemusnahan.',
                    409
                );
            }

            $status = strtolower((string) $peminjaman->STATUS_PEMINJAMAN);
            if (in_array($status, ['batal', 'dibatalkan'], true)) {
                return ApiResponse::error('Peminjaman sudah dibatalkan.', 422);
            }

            if (in_array($status, ['dikembalikan', 'kembali', 'selesai'], true)) {
                return ApiResponse::error('Peminjaman yang sudah dikembalikan tidak dapat dibatalkan.', 422);
            }

            $peminjaman->update(['STATUS_PEMINJAMAN' => 'Batal']);
            $this->syncCopyStatus((int) $peminjaman->ID_CP_KOLEKSI);

            return ApiResponse::success(
                new TrPeminjamanResource($this->findLoan($id)),
                'Peminjaman berhasil dibatalkan.'
            );
        });
    }

    public function riwayatSiswa(int $idSiswa): JsonResponse
    {
        $this->syncOverdueLoans();

        $peminjaman = $this->loanQuery()
            ->where('ID_SISWA_TETAP', $idSiswa)
            ->orderByDesc('ID_PEMINJAMAN')
            ->get();

        if ($peminjaman->isEmpty()) {
            return ApiResponse::notFound('Riwayat peminjaman siswa tidak ditemukan.');
        }

        return ApiResponse::success(
            new TrPeminjamanCollection($peminjaman),
            'Riwayat peminjaman siswa berhasil diambil.'
        );
    }

    public function laporanPeminjaman(Request $request): Response|JsonResponse
    {
        $this->syncOverdueLoans();

        $validated = $request->validate([
            'jenis_laporan' => ['required', 'in:guru,kelas,statistik_bulanan'],
            'bulan' => ['required', 'integer', 'between:1,12'],
            'tahun' => ['required', 'integer', 'min:2000', 'max:2100'],
        ]);

        return match ($validated['jenis_laporan']) {
            'guru' => $this->laporanPeminjamanGuru((int) $validated['bulan'], (int) $validated['tahun']),
            'kelas' => $this->laporanPeminjamanKelas((int) $validated['bulan'], (int) $validated['tahun']),
            default => $this->laporanStatistikPeminjamanBulanan((int) $validated['tahun']),
        };
    }

    private function laporanPeminjamanGuru(int $bulan, int $tahun): Response|JsonResponse
    {
        $startDate = Carbon::create($tahun, $bulan, 1)->startOfMonth();
        $endDate = Carbon::create($tahun, $bulan, 1)->endOfMonth();

        $items = $this->loanQuery()
            ->whereNotNull('NIP_KARYAWAN')
            ->excludeNonCirculation()
            ->whereBetween('TGL_PINJAM', [$startDate, $endDate])
            ->orderByDesc('TGL_PINJAM')
            ->orderByDesc('ID_PEMINJAMAN')
            ->get();

        if ($items->isEmpty()) {
            return ApiResponse::notFound('Data peminjaman guru tidak ditemukan.');
        }

        $data = $items->map(function (TrPeminjaman $item) {
            $copy = $item->cpKoleksi;
            $buku = $copy?->mstKoleksiBuku;

            return [
                'tgl_pinjam' => $item->TGL_PINJAM,
                'nama_guru' => $item->karyawan?->NAMA_KARYAWAN ?? '-',
                'mata_pelajaran' => $item->karyawan?->JABATAN_FUNGSIONAL ?? '-',
                'judul_buku' => $buku?->JUDUL_KOLEKSI ?? 'Koleksi #'.$item->ID_CP_KOLEKSI,
                'pengarang' => $buku?->PENGARANG ?? '-',
                'barcode' => $item->ID_CP_KOLEKSI,
                'tgl_kembali' => $item->TGL_KEMBALI,
                'keterangan' => $item->KETERANGAN_PEMINJAMAN ?? $item->STATUS_PEMINJAMAN ?? '-',
            ];
        });

        $pdf = Pdf::loadView('exports.perpustakaan.peminjaman_guru', array_merge([
            'data' => $data,
            'periodeLaporan' => $this->periodeLaporan($bulan, $tahun),
            'tempat' => 'Perpustakaan WIGATY LIBRARY',
            'totalGuru' => $items->pluck('NIP_KARYAWAN')->filter()->unique()->count(),
            'totalBuku' => $items->count(),
        ], PerpustakaanReportSigner::viewData()))->setPaper('a4', 'portrait');

        return $pdf->stream("laporan-peminjaman-guru-{$tahun}-".str_pad((string) $bulan, 2, '0', STR_PAD_LEFT).'.pdf');
    }

    private function laporanPeminjamanKelas(int $bulan, int $tahun): Response|JsonResponse
    {
        $peminjamanTable = (new TrPeminjaman)->getTable();
        $siswaKelasTable = (new SiswaKelas)->getTable();
        $kelasTable = (new Kelas)->getTable();

        $rows = DB::table($peminjamanTable)
            ->join(
                $siswaKelasTable,
                "{$peminjamanTable}.ID_SISWA_TETAP",
                '=',
                "{$siswaKelasTable}.ID_SISWA_TETAP"
            )
            ->join(
                $kelasTable,
                "{$siswaKelasTable}.ID_KELAS",
                '=',
                "{$kelasTable}.ID_KELAS"
            )
            ->whereNull("{$peminjamanTable}.NIP_KARYAWAN")
            ->whereMonth("{$peminjamanTable}.TGL_PINJAM", $bulan)
            ->whereYear("{$peminjamanTable}.TGL_PINJAM", $tahun)
            ->where("{$kelasTable}.IS_DELETE", false)
            ->where(function ($query) use ($peminjamanTable) {
                $this->excludeNonCirculationStatuses($query, "{$peminjamanTable}.STATUS_PEMINJAMAN");
            })
            ->selectRaw("{$kelasTable}.KODE_KELAS as kelas, COUNT({$peminjamanTable}.ID_PEMINJAMAN) as total")
            ->groupBy("{$kelasTable}.ID_KELAS", "{$kelasTable}.KODE_KELAS")
            ->orderBy("{$kelasTable}.KODE_KELAS")
            ->get();

        if ($rows->isEmpty()) {
            return ApiResponse::notFound('Data peminjaman berdasarkan kelas tidak ditemukan.');
        }

        $totalPeminjaman = (int) $rows->sum('total');
        $data = $rows->map(fn ($row) => [
            'kelas' => $row->kelas,
            'total' => (int) $row->total,
            'persentase' => $totalPeminjaman > 0
                ? round(((int) $row->total / $totalPeminjaman) * 100, 2)
                : 0,
        ])->all();

        $pdf = Pdf::loadView('exports.perpustakaan.peminjaman_kelas', array_merge([
            'data' => $data,
            'tahunAjaran' => $this->tahunAjaran(Carbon::create($tahun, $bulan, 1)),
            'periodeLaporan' => $this->periodeLaporan($bulan, $tahun),
            'totalPeminjaman' => $totalPeminjaman,
            'totalPersen' => $totalPeminjaman > 0 ? 100 : 0,
        ], PerpustakaanReportSigner::viewData()))->setPaper('a4', 'landscape');

        return $pdf->stream("laporan-peminjaman-kelas-{$tahun}-".str_pad((string) $bulan, 2, '0', STR_PAD_LEFT).'.pdf');
    }

    private function laporanStatistikPeminjamanBulanan(int $tahun): Response
    {
        $totals = TrPeminjaman::query()
            ->selectRaw('MONTH(TGL_PINJAM) as bulan_num, COUNT(*) as jumlah')
            ->excludeNonCirculation()
            ->whereYear('TGL_PINJAM', $tahun)
            ->groupBy('bulan_num')
            ->pluck('jumlah', 'bulan_num');

        Carbon::setLocale('id');

        $data = collect(range(1, 12))->map(fn (int $bulan) => [
            'no' => $bulan,
            'bulan' => Carbon::create($tahun, $bulan, 1)->locale('id')->translatedFormat('F'),
            'jumlah' => (int) ($totals[$bulan] ?? 0),
        ])->all();

        $pdf = Pdf::loadView('exports.perpustakaan.statistik_peminjaman_bulanan', array_merge([
            'data' => $data,
            'periodeTeks' => "Tahun {$tahun}",
            'tahunAjaran' => $this->tahunAjaran(Carbon::create($tahun, 7, 1)),
        ], PerpustakaanReportSigner::viewData()))->setPaper('a4', 'portrait');

        return $pdf->stream("laporan-statistik-peminjaman-bulanan-{$tahun}.pdf");
    }

    private function loanQuery(): Builder
    {
        return TrPeminjaman::query()->with([
            'mstSiswa',
            'karyawan',
            'cpKoleksi.mstKoleksiBuku',
            'cpKoleksi.mstKoleksiLaporan.pklSiswa',
        ]);
    }

    private function findLoan(int $id): ?TrPeminjaman
    {
        return $this->loanQuery()->find($id);
    }

    private function syncOverdueLoans(): void
    {
        TrPeminjaman::query()
            ->activeCirculation()
            ->whereDate('TGL_HARUS_KEMBALI', '<', today())
            ->whereNull('TGL_KEMBALI')
            ->update(['STATUS_PEMINJAMAN' => 'Terlambat']);
    }

    private function syncCopyStatus(int $copyId): void
    {
        $koleksi = CpKoleksi::query()
            ->with(['mstKoleksiBuku', 'mstKoleksiLaporan'])
            ->lockForUpdate()
            ->find($copyId);

        if (! $koleksi) {
            return;
        }

        if ($this->hasActiveDestruction($copyId)) {
            $koleksi->update(['STATUS_BUKU' => 'Dimusnahkan']);

            return;
        }

        if (
            TrPeminjaman::query()
                ->where('ID_CP_KOLEKSI', $copyId)
                ->activeCirculation()
                ->exists()
        ) {
            $status = 'Dipinjam';
        } elseif ($this->openBookingQuery()->where('ID_CP_KOLEKSI', $copyId)->exists()) {
            $status = 'Dibooking';
        } else {
            $lastReturnedCondition = TrPeminjaman::query()
                ->where('ID_CP_KOLEKSI', $copyId)
                ->whereNotNull('TGL_KEMBALI')
                ->orderByDesc('TGL_KEMBALI')
                ->orderByDesc('ID_PEMINJAMAN')
                ->value('KONDISI_BUKU');

            $status = in_array($lastReturnedCondition, ['Rusak', 'Hilang'], true)
                ? $lastReturnedCondition
                : ($this->masterIsInactive($koleksi) ? 'Tidak Tersedia' : 'Tersedia');
        }

        $koleksi->update(['STATUS_BUKU' => $status]);
    }

    private function hasActiveDestruction(int $copyId): bool
    {
        return TrPemusnahanBuku::query()
            ->where('ID_CP_KOLEKSI', $copyId)
            ->where('IS_DELETE', false)
            ->exists();
    }

    private function willBecomeActiveLoan(TrPeminjaman $peminjaman, array $data): bool
    {
        $nextReturnDate = array_key_exists('TGL_KEMBALI', $data)
            ? $data['TGL_KEMBALI']
            : $peminjaman->TGL_KEMBALI;

        if ($nextReturnDate) {
            return false;
        }

        $nextStatus = strtolower(trim((string) (
            $data['STATUS_PEMINJAMAN'] ?? $peminjaman->STATUS_PEMINJAMAN
        )));

        return ! in_array($nextStatus, TrPeminjaman::NON_CIRCULATION_STATUSES, true);
    }

    private function hasNewerLoanHistory(TrPeminjaman $peminjaman): bool
    {
        return TrPeminjaman::query()
            ->where('ID_CP_KOLEKSI', $peminjaman->ID_CP_KOLEKSI)
            ->where('ID_PEMINJAMAN', '>', $peminjaman->ID_PEMINJAMAN)
            ->exists();
    }

    private function hasOtherActiveLoan(TrPeminjaman $peminjaman): bool
    {
        return TrPeminjaman::query()
            ->where('ID_CP_KOLEKSI', $peminjaman->ID_CP_KOLEKSI)
            ->where('ID_PEMINJAMAN', '<>', $peminjaman->ID_PEMINJAMAN)
            ->activeCirculation()
            ->lockForUpdate()
            ->exists();
    }

    private function openBookingQuery(): Builder
    {
        return TrBooking::query()->whereRaw(
            "LOWER(TRIM(STATUS_BOOKING)) IN ('menunggu', 'booked', 'booking', 'siap diambil')"
        );
    }

    private function masterIsInactive(CpKoleksi $koleksi): bool
    {
        if ($koleksi->ISBN) {
            return (bool) $koleksi->mstKoleksiBuku?->IS_DELETE;
        }

        return (bool) $koleksi->mstKoleksiLaporan?->IS_DELETE;
    }

    private function nextId(Builder $query, string $column): int
    {
        $currentId = $query
            ->orderByDesc($column)
            ->lockForUpdate()
            ->value($column);

        return ((int) $currentId) + 1;
    }

    private function periodeLaporan(int $bulan, int $tahun): string
    {
        return Carbon::create($tahun, $bulan, 1)
            ->locale('id')
            ->translatedFormat('F Y');
    }

    private function tahunAjaran(Carbon $tanggal): string
    {
        return $tanggal->month >= 7
            ? $tanggal->year.'/'.($tanggal->year + 1)
            : ($tanggal->year - 1).'/'.$tanggal->year;
    }

    private function excludeNonCirculationStatuses($query, string $column)
    {
        $placeholders = implode(', ', array_fill(0, count(TrPeminjaman::NON_CIRCULATION_STATUSES), '?'));

        return $query
            ->whereNull($column)
            ->orWhereRaw(
                "LOWER(TRIM(COALESCE({$column}, ''))) NOT IN ({$placeholders})",
                TrPeminjaman::NON_CIRCULATION_STATUSES
            );
    }
}
