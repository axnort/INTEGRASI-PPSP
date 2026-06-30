<?php

namespace App\Http\Controllers\perpustakaan;

use App\Http\Controllers\Controller;
use App\Models\CpKoleksi;
use App\Models\MstKoleksiBuku;
use App\Models\MstKoleksiLaporan;
use App\Models\Siswa;
use App\Models\TrBooking;
use App\Models\TrPeminjaman;
use App\Responses\ApiResponse;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class PemustakaBookingController extends Controller
{
    private const STATUS_MENUNGGU = 'Menunggu';

    private const STATUS_KADALUWARSA = 'Kadaluwarsa';

    private const STATUS_DIBATALKAN = 'Dibatalkan';

    private const MAX_ACTIVE_DAILY_BOOKINGS_PER_STUDENT = 3;

    public function catalog(Request $request): JsonResponse
    {
        $data = $request->validate([
            'jenis' => ['nullable', Rule::in(['buku', 'laporan'])],
            'search' => ['nullable', 'string', 'max:100'],
            'kategori' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::in(['tersedia', 'kosong'])],
            'sort_by' => ['nullable', 'string'],
            'sort_direction' => ['nullable', Rule::in(['asc', 'desc'])],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:10'],
        ]);

        $this->expireOverdueBookings();

        $jenis = $data['jenis'] ?? 'buku';
        $perPage = (int) ($data['per_page'] ?? 10);
        $sortDirection = $data['sort_direction'] ?? 'asc';

        if ($jenis === 'laporan') {
            $query = $this->laporanCatalogQuery($data);
            $this->applyLaporanSort($query, $data['sort_by'] ?? 'judul', $sortDirection);
        } else {
            $query = $this->bukuCatalogQuery($data);
            $this->applyBukuSort($query, $data['sort_by'] ?? 'judul', $sortDirection);
        }

        $paginator = $query->paginate($perPage);

        $items = $paginator->getCollection()
            ->map(fn ($item) => $jenis === 'laporan'
                ? $this->formatLaporanCatalogItem($item)
                : $this->formatBukuCatalogItem($item))
            ->values();

        return ApiResponse::success([
            'items' => $items,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        ], 'Katalog perpustakaan berhasil diambil');
    }

    public function myBookings(Request $request): JsonResponse
    {
        $data = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'sort_by' => ['nullable', Rule::in(['tanggal', 'judul', 'status'])],
            'sort_direction' => ['nullable', Rule::in(['asc', 'desc'])],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:10'],
        ]);

        $this->expireOverdueBookings();

        /** @var Siswa $siswa */
        $siswa = $request->user();
        $sortBy = $data['sort_by'] ?? 'tanggal';
        $sortDirection = $data['sort_direction'] ?? 'desc';
        $perPage = (int) ($data['per_page'] ?? 10);

        $query = TrBooking::query()
            ->with([
                'cpKoleksi.mstKoleksiBuku.refKoleksis',
                'cpKoleksi.mstKoleksiLaporan.pklSiswa',
            ])
            ->where('ID_SISWA_TETAP', $siswa->ID_SISWA_TETAP);

        if (! empty($data['search'])) {
            $search = trim($data['search']);

            $query->where(function (Builder $builder) use ($search) {
                $builder
                    ->where('tr_booking.ID_TR_BOOKING', 'like', "%{$search}%")
                    ->orWhere('tr_booking.ID_CP_KOLEKSI', 'like', "%{$search}%")
                    ->orWhere('tr_booking.STATUS_BOOKING', 'like', "%{$search}%")
                    ->orWhereHas('cpKoleksi.mstKoleksiBuku', function (Builder $bookQuery) use ($search) {
                        $bookQuery
                            ->where('JUDUL_KOLEKSI', 'like', "%{$search}%")
                            ->orWhere('PENGARANG', 'like', "%{$search}%")
                            ->orWhere('ISBN', 'like', "%{$search}%")
                            ->orWhereHas('refKoleksis', function (Builder $categoryQuery) use ($search) {
                                $categoryQuery->where('DESKRIPSI_KATEGORI', 'like', "%{$search}%");
                            });
                    })
                    ->orWhereHas('cpKoleksi.mstKoleksiLaporan.pklSiswa', function (Builder $reportQuery) use ($search) {
                        $reportQuery
                            ->where('JUDUL_LAPORAN_PKL', 'like', "%{$search}%")
                            ->orWhere('STATUS_PKL_SISWA', 'like', "%{$search}%");
                    });
            });
        }

        match ($sortBy) {
            'judul' => $query
                ->leftJoin('cp_koleksi as sort_copy', 'sort_copy.ID_CP_KOLEKSI', '=', 'tr_booking.ID_CP_KOLEKSI')
                ->leftJoin('mst_koleksi_buku as sort_book', 'sort_book.ISBN', '=', 'sort_copy.ISBN')
                ->leftJoin('mst_koleksi_laporan as sort_report', 'sort_report.ID_MST_LAPORAN', '=', 'sort_copy.ID_MST_LAPORAN')
                ->leftJoin('pkl_siswa as sort_pkl', 'sort_pkl.ID_PKL_SISWA', '=', 'sort_report.ID_PKL_SISWA')
                ->select('tr_booking.*')
                ->orderByRaw('COALESCE(sort_book.JUDUL_KOLEKSI, sort_pkl.JUDUL_LAPORAN_PKL) '.$sortDirection),
            'status' => $query->orderBy('STATUS_BOOKING', $sortDirection),
            default => $query->orderBy('TGL_BOOKING', $sortDirection),
        };

        if ($sortBy !== 'tanggal') {
            $query->orderByDesc('TGL_BOOKING');
        }

        $paginator = $query->paginate($perPage);

        return ApiResponse::success([
            'items' => $paginator->getCollection()
                ->map(fn (TrBooking $booking) => $this->formatBookingItem($booking))
                ->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        ], 'Data booking siswa berhasil diambil');
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'id_cp_koleksi' => ['required', 'integer', 'exists:cp_koleksi,ID_CP_KOLEKSI'],
        ]);

        $this->expireOverdueBookings();

        /** @var Siswa $siswa */
        $siswa = $request->user();
        $booking = DB::transaction(function () use ($data, $siswa) {
            $activeBookingCount = $this->openBookingQuery()
                ->where('ID_SISWA_TETAP', $siswa->ID_SISWA_TETAP)
                ->whereDate('TGL_BOOKING', now()->toDateString())
                ->lockForUpdate()
                ->count();

            if ($activeBookingCount >= self::MAX_ACTIVE_DAILY_BOOKINGS_PER_STUDENT) {
                return 'limit_reached';
            }

            $copy = CpKoleksi::query()
                ->with(['mstKoleksiBuku', 'mstKoleksiLaporan'])
                ->lockForUpdate()
                ->find($data['id_cp_koleksi']);

            if (! $copy || $this->masterIsInactive($copy)) {
                return null;
            }

            if ($this->normalizeStatus($copy->STATUS_BUKU) !== 'tersedia') {
                return false;
            }

            if (
                $this->openBookingQuery()
                    ->where('ID_CP_KOLEKSI', $copy->ID_CP_KOLEKSI)
                    ->exists()
            ) {
                return false;
            }

            $booking = TrBooking::create([
                'ID_TR_BOOKING' => $this->nextId(TrBooking::query(), 'ID_TR_BOOKING'),
                'ID_CP_KOLEKSI' => $copy->ID_CP_KOLEKSI,
                'ID_SISWA_TETAP' => $siswa->ID_SISWA_TETAP,
                'STATUS_BOOKING' => self::STATUS_MENUNGGU,
                'TGL_BOOKING' => now(),
                'WAKTU_AMBIL' => null,
            ]);

            $copy->update(['STATUS_BUKU' => 'Dibooking']);

            return $booking;
        });

        if ($booking === 'limit_reached') {
            return ApiResponse::error(
                'Maksimal booking aktif per hari adalah '.self::MAX_ACTIVE_DAILY_BOOKINGS_PER_STUDENT.' koleksi.',
                422
            );
        }

        if ($booking === null) {
            return ApiResponse::error('Koleksi tidak tersedia untuk dibooking.', 422);
        }

        if ($booking === false) {
            return ApiResponse::error('Copy koleksi sudah tidak tersedia untuk dibooking.', 409);
        }

        $booking = TrBooking::query()
            ->with([
                'cpKoleksi.mstKoleksiBuku.refKoleksis',
                'cpKoleksi.mstKoleksiLaporan.pklSiswa',
            ])
            ->find($booking->ID_TR_BOOKING);

        return ApiResponse::success(
            $this->formatBookingItem($booking),
            'Booking koleksi berhasil disimpan',
            201
        );
    }

    public function cancel(Request $request, int $booking): JsonResponse
    {
        $this->expireOverdueBookings();

        /** @var Siswa $siswa */
        $siswa = $request->user();
        $bookingCopyId = TrBooking::query()
            ->where('ID_TR_BOOKING', $booking)
            ->where('ID_SISWA_TETAP', $siswa->ID_SISWA_TETAP)
            ->value('ID_CP_KOLEKSI');

        if (! $bookingCopyId) {
            return ApiResponse::error('Data booking tidak ditemukan.', 404);
        }

        $result = DB::transaction(function () use ($booking, $bookingCopyId, $siswa) {
            CpKoleksi::query()
                ->where('ID_CP_KOLEKSI', $bookingCopyId)
                ->lockForUpdate()
                ->first();

            $bookingData = TrBooking::query()
                ->where('ID_TR_BOOKING', $booking)
                ->where('ID_SISWA_TETAP', $siswa->ID_SISWA_TETAP)
                ->lockForUpdate()
                ->first();

            if (! $bookingData) {
                return 'not_found';
            }

            if (! $this->bookingCanBeCanceled($bookingData)) {
                return 'processed';
            }

            $bookingData->update(['STATUS_BOOKING' => self::STATUS_DIBATALKAN]);
            $this->syncCopyStatus((int) $bookingData->ID_CP_KOLEKSI);

            return 'canceled';
        });

        if ($result === 'not_found') {
            return ApiResponse::error('Data booking tidak ditemukan.', 404);
        }

        if ($result === 'processed') {
            return ApiResponse::error('Booking ini tidak dapat dibatalkan.', 422);
        }

        $bookingData = TrBooking::query()
            ->with([
                'cpKoleksi.mstKoleksiBuku.refKoleksis',
                'cpKoleksi.mstKoleksiLaporan.pklSiswa',
            ])
            ->where('ID_TR_BOOKING', $booking)
            ->where('ID_SISWA_TETAP', $siswa->ID_SISWA_TETAP)
            ->first();

        $bookingData->refresh()->load([
            'cpKoleksi.mstKoleksiBuku.refKoleksis',
            'cpKoleksi.mstKoleksiLaporan.pklSiswa',
        ]);

        return ApiResponse::success(
            $this->formatBookingItem($bookingData),
            'Booking berhasil dibatalkan'
        );
    }

    private function bukuCatalogQuery(array $data): Builder
    {
        $query = MstKoleksiBuku::query()
            ->with(['refKoleksis'])
            ->withCount([
                'cpKoleksi as total_copy_count',
                'cpKoleksi as available_copy_count' => function (Builder $query) {
                    $query->whereRaw('LOWER(TRIM(STATUS_BUKU)) = ?', ['tersedia']);
                },
            ])
            ->withMin([
                'cpKoleksi as available_copy_id' => function (Builder $query) {
                    $query->whereRaw('LOWER(TRIM(STATUS_BUKU)) = ?', ['tersedia']);
                },
            ], 'ID_CP_KOLEKSI')
            ->where('IS_DELETE', false);

        if (! empty($data['search'])) {
            $search = trim($data['search']);

            $query->where(function (Builder $builder) use ($search) {
                $builder
                    ->where('ISBN', 'like', "%{$search}%")
                    ->orWhere('JUDUL_KOLEKSI', 'like', "%{$search}%")
                    ->orWhere('PENGARANG', 'like', "%{$search}%")
                    ->orWhere('PENERBIT', 'like', "%{$search}%")
                    ->orWhere('NO_RAK_BUKU', 'like', "%{$search}%")
                    ->orWhereHas('refKoleksis', function (Builder $categoryQuery) use ($search) {
                        $categoryQuery->where('DESKRIPSI_KATEGORI', 'like', "%{$search}%");
                    });
            });
        }

        if (! empty($data['kategori']) && $data['kategori'] !== 'Semua') {
            $query->whereHas('refKoleksis', function (Builder $categoryQuery) use ($data) {
                $categoryQuery->where('DESKRIPSI_KATEGORI', $data['kategori']);
            });
        }

        if (($data['status'] ?? '') === 'tersedia') {
            $query->has('cpKoleksi', '>', 0)
                ->whereHas('cpKoleksi', fn (Builder $copyQuery) => $copyQuery->whereRaw('LOWER(TRIM(STATUS_BUKU)) = ?', ['tersedia']));
        } elseif (($data['status'] ?? '') === 'kosong') {
            $query->whereDoesntHave('cpKoleksi', fn (Builder $copyQuery) => $copyQuery->whereRaw('LOWER(TRIM(STATUS_BUKU)) = ?', ['tersedia']));
        }

        return $query;
    }

    private function laporanCatalogQuery(array $data): Builder
    {
        $query = MstKoleksiLaporan::query()
            ->with(['pklSiswa.siswa'])
            ->withCount([
                'cpKoleksi as total_copy_count',
                'cpKoleksi as available_copy_count' => function (Builder $query) {
                    $query->whereRaw('LOWER(TRIM(STATUS_BUKU)) = ?', ['tersedia']);
                },
            ])
            ->withMin([
                'cpKoleksi as available_copy_id' => function (Builder $query) {
                    $query->whereRaw('LOWER(TRIM(STATUS_BUKU)) = ?', ['tersedia']);
                },
            ], 'ID_CP_KOLEKSI')
            ->where('IS_DELETE', false);

        if (! empty($data['search'])) {
            $search = trim($data['search']);

            $query->where(function (Builder $builder) use ($search) {
                $builder
                    ->where('ID_MST_LAPORAN', 'like', "%{$search}%")
                    ->orWhere('ID_PKL_SISWA', 'like', "%{$search}%")
                    ->orWhereHas('pklSiswa', function (Builder $pklQuery) use ($search) {
                        $pklQuery
                            ->where('JUDUL_LAPORAN_PKL', 'like', "%{$search}%")
                            ->orWhere('STATUS_PKL_SISWA', 'like', "%{$search}%");
                    });
            });
        }

        if (($data['status'] ?? '') === 'tersedia') {
            $query->whereHas('cpKoleksi', fn (Builder $copyQuery) => $copyQuery->whereRaw('LOWER(TRIM(STATUS_BUKU)) = ?', ['tersedia']));
        } elseif (($data['status'] ?? '') === 'kosong') {
            $query->whereDoesntHave('cpKoleksi', fn (Builder $copyQuery) => $copyQuery->whereRaw('LOWER(TRIM(STATUS_BUKU)) = ?', ['tersedia']));
        }

        return $query;
    }

    private function applyBukuSort(Builder $query, string $sortBy, string $direction): void
    {
        match ($sortBy) {
            'isbn' => $query->orderBy('ISBN', $direction),
            'pengarang' => $query->orderBy('PENGARANG', $direction),
            'kategori' => $query->orderByRaw(
                "(select min(sort_ref.DESKRIPSI_KATEGORI)
                    from relation_1116 sort_rel
                    join ref_koleksi sort_ref on sort_ref.ID_REF_KOLEKSI = sort_rel.ID_REF_KOLEKSI
                    where sort_rel.ISBN = mst_koleksi_buku.ISBN) {$direction}"
            ),
            'stok' => $query->orderBy('available_copy_count', $direction),
            default => $query->orderBy('JUDUL_KOLEKSI', $direction),
        };

        if ($sortBy !== 'isbn') {
            $query->orderBy('ISBN');
        }
    }

    private function applyLaporanSort(Builder $query, string $sortBy, string $direction): void
    {
        match ($sortBy) {
            'id' => $query->orderBy('ID_MST_LAPORAN', $direction),
            'status' => $query->orderByRaw(
                "(select sort_pkl.STATUS_PKL_SISWA
                    from pkl_siswa as sort_pkl
                    where sort_pkl.ID_PKL_SISWA = mst_koleksi_laporan.ID_PKL_SISWA
                    limit 1) {$direction}"
            ),
            'stok' => $query->orderBy('available_copy_count', $direction),
            default => $query->orderByRaw(
                "(select sort_pkl.JUDUL_LAPORAN_PKL
                    from pkl_siswa as sort_pkl
                    where sort_pkl.ID_PKL_SISWA = mst_koleksi_laporan.ID_PKL_SISWA
                    limit 1) {$direction}"
            ),
        };

        if ($sortBy !== 'id') {
            $query->orderBy('ID_MST_LAPORAN');
        }
    }

    private function formatBukuCatalogItem(MstKoleksiBuku $book): array
    {
        $availableCopyCount = (int) ($book->available_copy_count ?? 0);

        return [
            'type' => 'buku',
            'id' => $book->ISBN,
            'id_cp_koleksi' => $book->available_copy_id,
            'title' => $book->JUDUL_KOLEKSI,
            'author' => $book->PENGARANG,
            'category' => $book->refKoleksis?->pluck('DESKRIPSI_KATEGORI')->filter()->implode(', ') ?: '-',
            'status' => $availableCopyCount > 0 ? 'Tersedia' : 'Kosong',
            'available_copy_count' => $availableCopyCount,
            'total_copy_count' => (int) ($book->total_copy_count ?? 0),
            'location' => $book->NO_RAK_BUKU,
            'cover_url' => $this->normalizeCoverUrl($book->LINK_COVER_BUKU),
            'description' => $book->KETERANGAN_BUKU,
            'raw' => [
                'isbn' => $book->ISBN,
                'penerbit' => $book->PENERBIT,
                'tahun' => $book->TAHUN,
                'jumlah_halaman' => $book->JUMLAH_HALAMAN,
            ],
        ];
    }

    private function formatLaporanCatalogItem(MstKoleksiLaporan $report): array
    {
        $availableCopyCount = (int) ($report->available_copy_count ?? 0);

        return [
            'type' => 'laporan',
            'id' => $report->ID_MST_LAPORAN,
            'id_cp_koleksi' => $report->available_copy_id,
            'title' => $report->pklSiswa?->JUDUL_LAPORAN_PKL ?? 'Laporan PKL #'.$report->ID_MST_LAPORAN,
            'author' => $report->pklSiswa?->siswa?->NAMA_SISWA_TETAP,
            'category' => 'Laporan PKL',
            'status' => $availableCopyCount > 0 ? 'Tersedia' : 'Kosong',
            'available_copy_count' => $availableCopyCount,
            'total_copy_count' => (int) ($report->total_copy_count ?? 0),
            'location' => 'Repository PKL',
            'cover_url' => null,
            'description' => $report->pklSiswa?->STATUS_PKL_SISWA
                ? 'Status PKL: '.$report->pklSiswa->STATUS_PKL_SISWA
                : null,
            'raw' => [
                'id_mst_laporan' => $report->ID_MST_LAPORAN,
                'id_pkl_siswa' => $report->ID_PKL_SISWA,
                'link_laporan_pkl' => $report->pklSiswa?->LINK_LAPORAN_PKL,
            ],
        ];
    }

    private function formatBookingItem(TrBooking $booking): array
    {
        $copy = $booking->cpKoleksi;
        $book = $copy?->mstKoleksiBuku;
        $report = $copy?->mstKoleksiLaporan;
        $isBook = $book !== null;

        return [
            'id' => $booking->ID_TR_BOOKING,
            'id_cp_koleksi' => $booking->ID_CP_KOLEKSI,
            'type' => $isBook ? 'buku' : 'laporan',
            'title' => $isBook
                ? $book?->JUDUL_KOLEKSI
                : ($report?->pklSiswa?->JUDUL_LAPORAN_PKL ?? 'Laporan PKL #'.$report?->ID_MST_LAPORAN),
            'author' => $isBook ? $book?->PENGARANG : $report?->pklSiswa?->siswa?->NAMA_SISWA_TETAP,
            'category' => $isBook
                ? ($book?->refKoleksis?->pluck('DESKRIPSI_KATEGORI')->filter()->implode(', ') ?: '-')
                : 'Laporan PKL',
            'status_booking' => $booking->STATUS_BOOKING,
            'tgl_booking' => $booking->TGL_BOOKING,
            'waktu_ambil' => $booking->WAKTU_AMBIL,
            'status_buku' => $copy?->STATUS_BUKU,
            'cover_url' => $isBook ? $this->normalizeCoverUrl($book?->LINK_COVER_BUKU) : null,
        ];
    }

    private function expireOverdueBookings(): void
    {
        $expired = $this->openBookingQuery()
            ->whereDate('TGL_BOOKING', '<', Carbon::today())
            ->whereNull('WAKTU_AMBIL')
            ->get(['ID_TR_BOOKING', 'ID_CP_KOLEKSI']);

        if ($expired->isEmpty()) {
            return;
        }

        DB::transaction(function () use ($expired) {
            TrBooking::whereIn('ID_TR_BOOKING', $expired->pluck('ID_TR_BOOKING'))
                ->update(['STATUS_BOOKING' => self::STATUS_KADALUWARSA]);

            foreach ($expired->pluck('ID_CP_KOLEKSI')->filter()->unique() as $copyId) {
                $this->syncCopyStatus((int) $copyId);
            }
        });
    }

    private function syncCopyStatus(int $copyId): void
    {
        $copy = CpKoleksi::with(['mstKoleksiBuku', 'mstKoleksiLaporan'])->find($copyId);

        if (! $copy) {
            return;
        }

        if (TrPeminjaman::where('ID_CP_KOLEKSI', $copyId)->activeCirculation()->exists()) {
            $status = 'Dipinjam';
        } elseif ($this->openBookingQuery()->where('ID_CP_KOLEKSI', $copyId)->exists()) {
            $status = 'Dibooking';
        } else {
            $status = $this->masterIsInactive($copy) ? 'Tidak Tersedia' : 'Tersedia';
        }

        $copy->update(['STATUS_BUKU' => $status]);
    }

    private function openBookingQuery(): Builder
    {
        return TrBooking::query()->whereRaw(
            "LOWER(TRIM(STATUS_BOOKING)) IN ('menunggu', 'booked', 'booking', 'siap diambil')"
        );
    }

    private function bookingCanBeCanceled(TrBooking $booking): bool
    {
        if ($booking->WAKTU_AMBIL !== null) {
            return false;
        }

        return in_array($this->normalizeStatus($booking->STATUS_BOOKING), [
            'menunggu',
            'booked',
            'booking',
            'siap diambil',
        ], true);
    }

    private function masterIsInactive(CpKoleksi $copy): bool
    {
        if ($copy->ISBN) {
            return (bool) $copy->mstKoleksiBuku?->IS_DELETE;
        }

        return (bool) $copy->mstKoleksiLaporan?->IS_DELETE;
    }

    private function normalizeStatus(?string $status): string
    {
        return strtolower(trim((string) $status));
    }

    private function nextId(Builder $query, string $column): int
    {
        $currentId = $query
            ->orderByDesc($column)
            ->lockForUpdate()
            ->value($column);

        return ((int) $currentId) + 1;
    }

    private function normalizeCoverUrl(?string $coverPath): ?string
    {
        $coverPath = trim((string) $coverPath);

        if ($coverPath === '') {
            return null;
        }

        if (str_starts_with($coverPath, 'data:') || preg_match('#^(https?:)?//#i', $coverPath)) {
            return $coverPath;
        }

        $requestBaseUrl = request()
            ? rtrim(request()->getSchemeAndHttpHost(), '/')
            : '';

        $relativePath = ltrim($coverPath, '/');
        $storagePath = '/storage/'.$relativePath;

        return $requestBaseUrl !== '' ? $requestBaseUrl.$storagePath : $storagePath;
    }
}
