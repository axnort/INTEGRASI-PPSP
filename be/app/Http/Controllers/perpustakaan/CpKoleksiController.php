<?php

namespace App\Http\Controllers\perpustakaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\perpustakaan\SearchCpKoleksiRequest;
use App\Http\Requests\perpustakaan\StoreCpKoleksiLaporanRequest;
use App\Http\Requests\perpustakaan\StoreCpKoleksiRequest;
use App\Http\Requests\perpustakaan\UpdateCpKoleksiRequest;
use App\Http\Resources\perpustakaan\CpKoleksiCollection;
use App\Http\Resources\perpustakaan\CpKoleksiResource;
use App\Models\CpKoleksi;
use App\Models\MstKoleksiBuku;
use App\Models\MstKoleksiLaporan;
use App\Models\TrBooking;
use App\Models\TrPeminjaman;
use App\Responses\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class CpKoleksiController extends Controller
{
    public function index(string $isbn): JsonResponse
    {
        $items = $this->copyQuery()
            ->where('ISBN', $isbn)
            ->orderBy('ID_CP_KOLEKSI')
            ->get();

        $this->appendCopyOrder($items);

        if ($items->isEmpty()) {
            return ApiResponse::success([], 'Data copy buku tidak ditemukan');
        }

        return ApiResponse::success(
            new CpKoleksiCollection($items),
            'Data copy buku berhasil diambil'
        );
    }

    public function indexByLaporan(int $id): JsonResponse
    {
        $items = $this->copyQuery()
            ->where('ID_MST_LAPORAN', $id)
            ->orderBy('ID_CP_KOLEKSI')
            ->get();

        $this->appendCopyOrder($items);

        if ($items->isEmpty()) {
            return ApiResponse::success([], 'Data copy laporan tidak ditemukan');
        }

        return ApiResponse::success(
            new CpKoleksiCollection($items),
            'Data copy laporan berhasil diambil'
        );
    }

    public function show(int $id): JsonResponse
    {
        $copy = $this->copyQuery()->find($id);

        if (! $copy) {
            return ApiResponse::notFound('Data copy koleksi tidak ditemukan');
        }

        $this->appendCopyOrderToItem($copy);

        return ApiResponse::success(
            new CpKoleksiResource($copy),
            'Detail copy koleksi berhasil diambil'
        );
    }

    public function search(SearchCpKoleksiRequest $request): JsonResponse
    {
        $data = $request->validated();
        $search = trim((string) ($data['search'] ?? ''));
        $copyId = $data['copy_id'] ?? null;
        $studentId = (int) ($data['id_siswa_tetap'] ?? 0);

        if ($search === '' && ! $copyId) {
            return ApiResponse::success([], 'Data pencarian copy koleksi');
        }

        $query = $this->copyQuery()
            ->where(function (Builder $builder) {
                $builder
                    ->whereHas('mstKoleksiBuku', function (Builder $bookQuery) {
                        $bookQuery->where('IS_DELETE', false);
                    })
                    ->orWhereHas('mstKoleksiLaporan', function (Builder $reportQuery) {
                        $reportQuery->where('IS_DELETE', false);
                    });
            });

        if (! empty($data['status'])) {
            $query->whereIn('STATUS_BUKU', $data['status']);
        }

        if (! empty($data['for_peminjaman']) && ! $copyId) {
            $query
                ->whereDoesntHave('trPeminjaman', fn (Builder $loanQuery) => $loanQuery->activeCirculation())
                ->where(function (Builder $availabilityQuery) use ($studentId) {
                    $availabilityQuery->where(function (Builder $availableQuery) {
                        $availableQuery
                            ->whereRaw('LOWER(TRIM(STATUS_BUKU)) = ?', ['tersedia'])
                            ->whereDoesntHave('trBooking', function (Builder $bookingQuery) {
                                $bookingQuery->whereRaw(
                                    "LOWER(TRIM(STATUS_BOOKING)) IN ('menunggu', 'booked', 'booking', 'siap diambil')"
                                );
                            });
                    });

                    if ($studentId > 0) {
                        $availabilityQuery->orWhere(function (Builder $bookedByStudentQuery) use ($studentId) {
                            $bookedByStudentQuery
                                ->whereRaw("LOWER(TRIM(STATUS_BUKU)) IN ('dibooking', 'tersedia')")
                                ->whereHas('trBooking', function (Builder $bookingQuery) use ($studentId) {
                                    $bookingQuery
                                        ->where('ID_SISWA_TETAP', $studentId)
                                        ->whereRaw(
                                            "LOWER(TRIM(STATUS_BOOKING)) IN ('menunggu', 'booked', 'booking', 'siap diambil')"
                                        );
                                });
                        });
                    }
                });
        }

        if ($copyId) {
            $query->where('ID_CP_KOLEKSI', $copyId);
        } else {
            $query->where(function (Builder $builder) use ($search) {
                $builder
                    ->whereRaw('CAST(ID_CP_KOLEKSI AS CHAR) LIKE ?', ["%{$search}%"])
                    ->orWhereHas('mstKoleksiBuku', function (Builder $bookQuery) use ($search) {
                        $bookQuery
                            ->where('JUDUL_KOLEKSI', 'like', "%{$search}%")
                            ->orWhere('ISBN', 'like', "%{$search}%")
                            ->orWhere('PENGARANG', 'like', "%{$search}%")
                            ->orWhere('PENERBIT', 'like', "%{$search}%");
                    })
                    ->orWhereHas(
                        'mstKoleksiLaporan.pklSiswa',
                        function (Builder $reportQuery) use ($search) {
                            $reportQuery
                                ->where('JUDUL_LAPORAN_PKL', 'like', "%{$search}%")
                                ->orWhereRaw('CAST(ID_PKL_SISWA AS CHAR) LIKE ?', ["%{$search}%"])
                                ->orWhere('STATUS_PKL_SISWA', 'like', "%{$search}%");
                        }
                    );
            });
        }

        $items = $query
            ->orderBy('ID_CP_KOLEKSI')
            ->limit((int) ($data['limit'] ?? 10))
            ->get();

        $this->appendCopyOrder($items);

        return ApiResponse::success(
            new CpKoleksiCollection($items),
            'Data pencarian copy koleksi'
        );
    }

    public function store(StoreCpKoleksiRequest $request, string $isbn): JsonResponse
    {
        $data = $request->validated();
        $jumlahCopy = (int) ($data['JUMLAH_COPY'] ?? 1);

        $result = DB::transaction(function () use ($isbn, $data, $jumlahCopy) {
            $book = MstKoleksiBuku::query()
                ->where('ISBN', $isbn)
                ->lockForUpdate()
                ->first();

            if (! $book) {
                return ApiResponse::notFound('Data koleksi buku tidak ditemukan');
            }

            $status = $book->IS_DELETE
                ? 'Tidak Tersedia'
                : $data['STATUS_BUKU'];
            $nextId = $this->nextId();
            $items = collect();

            for ($index = 0; $index < $jumlahCopy; $index++) {
                $items->push(CpKoleksi::query()->create([
                    'ID_CP_KOLEKSI' => $nextId + $index,
                    'ISBN' => $book->ISBN,
                    'ID_MST_LAPORAN' => null,
                    'STATUS_BUKU' => $status,
                ]));
            }

            $this->syncJumlahEksemplar($book->ISBN);

            return $items;
        });

        if ($result instanceof JsonResponse) {
            return $result;
        }

        $items = $this->copyQuery()
            ->whereIn('ID_CP_KOLEKSI', $result->pluck('ID_CP_KOLEKSI'))
            ->orderBy('ID_CP_KOLEKSI')
            ->get();
        $this->appendCopyOrder($items);

        return ApiResponse::success(
            new CpKoleksiCollection($items),
            'Copy buku berhasil ditambahkan',
            201
        );
    }

    public function storeByLaporan(
        StoreCpKoleksiLaporanRequest $request,
        int $id
    ): JsonResponse {
        $data = $request->validated();
        $jumlahCopy = (int) ($data['JUMLAH_COPY'] ?? 1);

        $result = DB::transaction(function () use ($id, $data, $jumlahCopy) {
            $report = MstKoleksiLaporan::query()
                ->where('ID_MST_LAPORAN', $id)
                ->lockForUpdate()
                ->first();

            if (! $report) {
                return ApiResponse::notFound('Data koleksi laporan tidak ditemukan');
            }

            $status = $report->IS_DELETE
                ? 'Tidak Tersedia'
                : ($data['STATUS_BUKU'] ?? 'Tersedia');
            $nextId = $this->nextId();
            $items = collect();

            for ($index = 0; $index < $jumlahCopy; $index++) {
                $items->push(CpKoleksi::query()->create([
                    'ID_CP_KOLEKSI' => $nextId + $index,
                    'ISBN' => null,
                    'ID_MST_LAPORAN' => $report->ID_MST_LAPORAN,
                    'STATUS_BUKU' => $status,
                ]));
            }

            return $items;
        });

        if ($result instanceof JsonResponse) {
            return $result;
        }

        $items = $this->copyQuery()
            ->whereIn('ID_CP_KOLEKSI', $result->pluck('ID_CP_KOLEKSI'))
            ->orderBy('ID_CP_KOLEKSI')
            ->get();
        $this->appendCopyOrder($items);

        return ApiResponse::success(
            new CpKoleksiCollection($items),
            'Copy laporan berhasil ditambahkan',
            201
        );
    }

    public function update(UpdateCpKoleksiRequest $request, int $id): JsonResponse
    {
        $copy = $this->copyQuery()->find($id);

        if (! $copy) {
            return ApiResponse::notFound('Data copy koleksi tidak ditemukan');
        }

        $data = $request->validated();

        if (array_key_exists('ID_MST_LAPORAN', $data) && $copy->ISBN) {
            return ApiResponse::error(
                'Copy buku tidak dapat dipindahkan menjadi copy laporan.',
                422
            );
        }

        if (
            array_key_exists('STATUS_BUKU', $data)
            && $this->normalizeStatus($data['STATUS_BUKU'])
                !== $this->normalizeStatus($copy->STATUS_BUKU)
            && $copy->trPemusnahanBuku()->where('IS_DELETE', false)->exists()
        ) {
            return ApiResponse::error(
                'Status copy tidak dapat diubah karena sudah masuk pemusnahan.',
                409
            );
        }

        if (
            array_key_exists('STATUS_BUKU', $data)
            && $this->normalizeStatus($data['STATUS_BUKU'])
                !== $this->normalizeStatus($copy->STATUS_BUKU)
            && $this->hasActiveTransaction($copy)
        ) {
            return ApiResponse::error(
                'Status copy tidak dapat diubah karena masih memiliki transaksi aktif.',
                409
            );
        }

        if (
            array_key_exists('STATUS_BUKU', $data)
            && $this->normalizeStatus($data['STATUS_BUKU']) === 'tersedia'
            && $this->masterIsInactive($copy)
        ) {
            $data['STATUS_BUKU'] = 'Tidak Tersedia';
        }

        DB::transaction(function () use ($copy, $data) {
            $copy->update($data);
            $this->syncJumlahEksemplar($copy->ISBN);
        });

        $copy = $this->copyQuery()->find($id);
        $this->appendCopyOrderToItem($copy);

        return ApiResponse::success(
            new CpKoleksiResource($copy),
            'Data copy koleksi berhasil diperbarui'
        );
    }

    public function destroy(int $id): JsonResponse
    {
        $copy = $this->copyQuery()->find($id);

        if (! $copy) {
            return ApiResponse::notFound('Data copy koleksi tidak ditemukan');
        }

        if (
            $copy->trPeminjaman()->exists()
            || $copy->trBooking()->exists()
            || $copy->trPemusnahanBuku()->exists()
        ) {
            return ApiResponse::error(
                'Copy tidak dapat dihapus karena memiliki riwayat transaksi.',
                422
            );
        }

        $isbn = $copy->ISBN;

        DB::transaction(function () use ($copy, $isbn) {
            $copy->delete();
            $this->syncJumlahEksemplar($isbn);
        });

        return ApiResponse::success(null, 'Data copy koleksi berhasil dihapus');
    }

    private function copyQuery(): Builder
    {
        return CpKoleksi::query()
            ->with([
                'mstKoleksiBuku',
                'mstKoleksiLaporan.pklSiswa',
                'trBooking' => fn ($query) => $query
                    ->whereRaw("LOWER(TRIM(STATUS_BOOKING)) IN ('menunggu', 'booked', 'booking', 'siap diambil')")
                    ->latest('ID_TR_BOOKING'),
                'trBooking.mstSiswa',
            ])
            ->withCount([
                'trPeminjaman',
                'trBooking',
                'trPemusnahanBuku' => fn ($query) => $query->where('IS_DELETE', false),
                'trPeminjaman as active_peminjaman_count' => fn ($query) => $query->activeCirculation(),
            ]);
    }

    private function appendCopyOrder(Collection $items): void
    {
        foreach ($items as $item) {
            $this->appendCopyOrderToItem($item);
        }
    }

    private function appendCopyOrderToItem(?CpKoleksi $copy): void
    {
        if (! $copy) {
            return;
        }

        $query = CpKoleksi::query()
            ->where('ID_CP_KOLEKSI', '<=', $copy->ID_CP_KOLEKSI);

        if ($copy->ISBN) {
            $query->where('ISBN', $copy->ISBN);
        } elseif ($copy->ID_MST_LAPORAN) {
            $query->where('ID_MST_LAPORAN', $copy->ID_MST_LAPORAN);
        } else {
            $copy->setAttribute('COPY_KE', null);

            return;
        }

        $copy->setAttribute('COPY_KE', $query->count());
    }

    private function hasActiveTransaction(CpKoleksi $copy): bool
    {
        $hasLoan = TrPeminjaman::query()
            ->where('ID_CP_KOLEKSI', $copy->ID_CP_KOLEKSI)
            ->activeCirculation()
            ->exists();

        $hasBooking = TrBooking::query()
            ->where('ID_CP_KOLEKSI', $copy->ID_CP_KOLEKSI)
            ->whereRaw(
                "LOWER(TRIM(STATUS_BOOKING)) IN ('menunggu', 'booked', 'booking', 'siap diambil')"
            )
            ->exists();

        return $hasLoan || $hasBooking;
    }

    private function masterIsInactive(CpKoleksi $copy): bool
    {
        if ($copy->ISBN) {
            return (bool) $copy->mstKoleksiBuku?->IS_DELETE;
        }

        return (bool) $copy->mstKoleksiLaporan?->IS_DELETE;
    }

    private function syncJumlahEksemplar(?string $isbn): void
    {
        if (! $isbn) {
            return;
        }

        MstKoleksiBuku::query()
            ->where('ISBN', $isbn)
            ->update([
                'JUMLAH_EKSEMPLAR' => CpKoleksi::query()
                    ->where('ISBN', $isbn)
                    ->whereRaw(
                        "LOWER(TRIM(COALESCE(STATUS_BUKU, ''))) NOT IN (?, ?, ?)",
                        ['hilang', 'rusak', 'dimusnahkan']
                    )
                    ->count(),
            ]);
    }

    private function nextId(): int
    {
        $currentId = CpKoleksi::query()
            ->orderByDesc('ID_CP_KOLEKSI')
            ->lockForUpdate()
            ->value('ID_CP_KOLEKSI');

        return ((int) $currentId) + 1;
    }

    private function normalizeStatus(?string $status): string
    {
        return strtolower(trim((string) $status));
    }
}
