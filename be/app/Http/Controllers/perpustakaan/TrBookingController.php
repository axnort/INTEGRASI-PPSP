<?php

namespace App\Http\Controllers\perpustakaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\perpustakaan\ConfirmBookingRequest;
use App\Http\Requests\perpustakaan\IndexBookingRequest;
use App\Http\Requests\perpustakaan\StoreBookingRequest;
use App\Http\Resources\perpustakaan\TrBookingCollection;
use App\Http\Resources\perpustakaan\TrBookingResource;
use App\Models\CpKoleksi;
use App\Models\TrBooking;
use App\Models\TrPeminjaman;
use App\Responses\ApiResponse;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class TrBookingController extends Controller
{
    private const STATUS_MENUNGGU = 'Menunggu';

    private const STATUS_DIBATALKAN = 'Dibatalkan';

    private const STATUS_DIAMBIL = 'Diambil';

    private const STATUS_KADALUWARSA = 'Kadaluwarsa';

    public function index(IndexBookingRequest $request): JsonResponse
    {
        $data = $request->validated();
        $this->expireOverdueBookings();

        $query = $this->bookingQuery()
            ->orderByDesc('ID_TR_BOOKING');

        if (! empty($data['tanggal'])) {
            $query->whereDate('TGL_BOOKING', $data['tanggal']);
        }

        if (! empty($data['status_booking'])) {
            $query->where('STATUS_BOOKING', $data['status_booking']);
        }

        if (! empty($data['id_siswa_tetap'])) {
            $query->where('ID_SISWA_TETAP', $data['id_siswa_tetap']);
        }

        $items = $query->get();
        $this->appendCopyOrder($items);

        if ($items->isEmpty()) {
            return ApiResponse::success([], 'Data booking tidak ditemukan');
        }

        return ApiResponse::success(
            new TrBookingCollection($items),
            'Data booking berhasil diambil'
        );
    }

    public function show(int $id): JsonResponse
    {
        $this->expireOverdueBookings();

        $booking = $this->bookingQuery()->find($id);

        if (! $booking) {
            return ApiResponse::notFound('Data booking tidak ditemukan');
        }

        $this->appendCopyOrderToBooking($booking);

        return ApiResponse::success(
            new TrBookingResource($booking),
            'Detail booking berhasil diambil'
        );
    }

    public function store(StoreBookingRequest $request): JsonResponse
    {
        $data = $request->validated();
        $studentId = $data['ID_SISWA_TETAP'] ?? null;

        if (! $studentId) {
            return ApiResponse::error('ID siswa wajib dipilih.', 422);
        }

        $this->expireOverdueBookings();

        $booking = DB::transaction(function () use ($data, $studentId) {
            $copy = CpKoleksi::query()
                ->with([
                    'mstKoleksiBuku',
                    'mstKoleksiLaporan',
                ])
                ->lockForUpdate()
                ->find($data['ID_CP_KOLEKSI']);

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
                'ID_SISWA_TETAP' => $studentId,
                'STATUS_BOOKING' => self::STATUS_MENUNGGU,
                'TGL_BOOKING' => now(),
                'WAKTU_AMBIL' => null,
            ]);

            $copy->update([
                'STATUS_BUKU' => 'Dibooking',
            ]);

            return $booking;
        });

        if ($booking === null) {
            return ApiResponse::error('Koleksi tidak tersedia untuk dibooking.', 422);
        }

        if ($booking === false) {
            return ApiResponse::error('Copy koleksi sudah tidak tersedia untuk dibooking.', 409);
        }

        $booking = $this->bookingQuery()->find($booking->ID_TR_BOOKING);
        $this->appendCopyOrderToBooking($booking);

        return ApiResponse::success(
            new TrBookingResource($booking),
            'Booking koleksi berhasil disimpan',
            201
        );
    }

    public function cancel(int $id): JsonResponse
    {
        $this->expireOverdueBookings();
        $bookingCopyId = TrBooking::query()
            ->where('ID_TR_BOOKING', $id)
            ->value('ID_CP_KOLEKSI');

        if (! $bookingCopyId) {
            return ApiResponse::notFound('Data booking tidak ditemukan');
        }

        $result = DB::transaction(function () use ($bookingCopyId, $id) {
            CpKoleksi::query()
                ->where('ID_CP_KOLEKSI', $bookingCopyId)
                ->lockForUpdate()
                ->first();

            $booking = TrBooking::query()->lockForUpdate()->find($id);

            if (! $booking) {
                return 'not_found';
            }

            if (! $this->isOpenStatus($booking->STATUS_BOOKING)) {
                return 'processed';
            }

            $booking->update([
                'STATUS_BOOKING' => self::STATUS_DIBATALKAN,
                'WAKTU_AMBIL' => null,
            ]);

            $this->syncCopyStatus((int) $booking->ID_CP_KOLEKSI);

            return 'canceled';
        });

        if ($result === 'not_found') {
            return ApiResponse::notFound('Data booking tidak ditemukan');
        }

        if ($result === 'processed') {
            return ApiResponse::error('Booking sudah diproses dan tidak dapat dibatalkan.', 422);
        }

        $booking = $this->bookingQuery()->find($id);
        $this->appendCopyOrderToBooking($booking);

        return ApiResponse::success(
            new TrBookingResource($booking),
            'Booking berhasil dibatalkan'
        );
    }

    public function confirm(ConfirmBookingRequest $request, int $id): JsonResponse
    {
        $data = $request->validated();
        $this->expireOverdueBookings();

        $borrowedAt = now();
        $dueAt = ! empty($data['TGL_HARUS_KEMBALI'])
            ? Carbon::parse($data['TGL_HARUS_KEMBALI'])->endOfDay()
            : $borrowedAt->copy()->addDays(7);
        $employeeId = $request->user()?->NIP_KARYAWAN;

        if (! $employeeId) {
            return ApiResponse::forbidden('Data karyawan yang mengonfirmasi tidak ditemukan.');
        }

        $bookingCopyId = TrBooking::query()
            ->where('ID_TR_BOOKING', $id)
            ->value('ID_CP_KOLEKSI');

        if (! $bookingCopyId) {
            return ApiResponse::notFound('Data booking tidak ditemukan');
        }

        $result = DB::transaction(function () use (
            $bookingCopyId,
            $id,
            $borrowedAt,
            $dueAt,
            $employeeId,
            $data
        ) {
            $copy = CpKoleksi::query()
                ->with(['mstKoleksiBuku', 'mstKoleksiLaporan'])
                ->lockForUpdate()
                ->find($bookingCopyId);

            $booking = TrBooking::query()
                ->with([
                    'cpKoleksi.mstKoleksiBuku',
                    'cpKoleksi.mstKoleksiLaporan',
                ])
                ->lockForUpdate()
                ->find($id);

            if (! $booking) {
                return 'not_found';
            }

            if (! $this->isOpenStatus($booking->STATUS_BOOKING)) {
                return 'processed';
            }

            if (
                ! $copy
                || (int) $booking->ID_CP_KOLEKSI !== (int) $bookingCopyId
                || $this->masterIsInactive($copy)
            ) {
                return 'unavailable';
            }

            if (in_array($this->normalizeStatus($copy->STATUS_BUKU), ['rusak', 'hilang'], true)) {
                return 'damaged_or_missing';
            }

            if (
                TrPeminjaman::where('ID_CP_KOLEKSI', $booking->ID_CP_KOLEKSI)
                    ->activeCirculation()
                    ->exists()
            ) {
                return 'borrowed';
            }

            TrPeminjaman::create([
                'ID_PEMINJAMAN' => $this->nextId(
                    TrPeminjaman::query(),
                    'ID_PEMINJAMAN'
                ),
                'ID_SISWA_TETAP' => $booking->ID_SISWA_TETAP,
                'ID_CP_KOLEKSI' => $booking->ID_CP_KOLEKSI,
                'NIP_KARYAWAN' => $employeeId,
                'TGL_PINJAM' => $borrowedAt,
                'TGL_HARUS_KEMBALI' => $dueAt,
                'TGL_KEMBALI' => null,
                'STATUS_PEMINJAMAN' => 'Dipinjam',
                'KONDISI_BUKU' => 'Baik',
                'KETERANGAN_PEMINJAMAN' => $data['KETERANGAN_PEMINJAMAN']
                    ?? 'Hasil konfirmasi booking BK-'.$booking->ID_TR_BOOKING,
                'DENDA_PEMINJAMAN' => 0,
            ]);

            $booking->update([
                'STATUS_BOOKING' => self::STATUS_DIAMBIL,
                'WAKTU_AMBIL' => $borrowedAt,
            ]);

            $booking->cpKoleksi()->update([
                'STATUS_BUKU' => 'Dipinjam',
            ]);

            return 'confirmed';
        });

        if ($result === 'not_found') {
            return ApiResponse::notFound('Data booking tidak ditemukan');
        }

        if ($result === 'processed') {
            return ApiResponse::error('Booking sudah diproses dan tidak dapat dikonfirmasi.', 422);
        }

        if ($result === 'unavailable') {
            return ApiResponse::error('Koleksi tidak aktif atau tidak ditemukan.', 422);
        }

        if ($result === 'damaged_or_missing') {
            return ApiResponse::error('Koleksi berstatus rusak atau hilang dan tidak dapat dipinjam.', 422);
        }

        if ($result === 'borrowed') {
            return ApiResponse::error('Copy koleksi sedang dipinjam.', 409);
        }

        $booking = $this->bookingQuery()->find($id);
        $this->appendCopyOrderToBooking($booking);

        return ApiResponse::success(
            new TrBookingResource($booking),
            'Booking berhasil dikonfirmasi menjadi peminjaman'
        );
    }

    private function bookingQuery(): Builder
    {
        return TrBooking::query()->with([
            'mstSiswa',
            'cpKoleksi.mstKoleksiBuku',
            'cpKoleksi.mstKoleksiLaporan.pklSiswa',
        ]);
    }

    private function openBookingQuery(): Builder
    {
        return TrBooking::query()->whereRaw(
            "LOWER(TRIM(STATUS_BOOKING)) IN ('menunggu', 'booked', 'booking', 'siap diambil')"
        );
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
            TrBooking::whereIn(
                'ID_TR_BOOKING',
                $expired->pluck('ID_TR_BOOKING')
            )->update([
                'STATUS_BOOKING' => self::STATUS_KADALUWARSA,
            ]);

            foreach ($expired->pluck('ID_CP_KOLEKSI')->filter()->unique() as $copyId) {
                $this->syncCopyStatus((int) $copyId);
            }
        });
    }

    private function syncCopyStatus(int $copyId): void
    {
        $copy = CpKoleksi::with([
            'mstKoleksiBuku',
            'mstKoleksiLaporan',
        ])->find($copyId);

        if (! $copy) {
            return;
        }

        if (
            TrPeminjaman::where('ID_CP_KOLEKSI', $copyId)
                ->activeCirculation()
                ->exists()
        ) {
            $status = 'Dipinjam';
        } elseif ($this->openBookingQuery()->where('ID_CP_KOLEKSI', $copyId)->exists()) {
            $status = 'Dibooking';
        } else {
            $status = $this->masterIsInactive($copy) ? 'Tidak Tersedia' : 'Tersedia';
        }

        $copy->update([
            'STATUS_BUKU' => $status,
        ]);
    }

    private function masterIsInactive(CpKoleksi $copy): bool
    {
        if ($copy->ISBN) {
            return (bool) $copy->mstKoleksiBuku?->IS_DELETE;
        }

        return (bool) $copy->mstKoleksiLaporan?->IS_DELETE;
    }

    private function appendCopyOrder($bookings): void
    {
        foreach ($bookings as $booking) {
            $this->appendCopyOrderToBooking($booking);
        }
    }

    private function appendCopyOrderToBooking(?TrBooking $booking): void
    {
        $copy = $booking?->cpKoleksi;

        if (! $copy) {
            return;
        }

        $query = CpKoleksi::where('ID_CP_KOLEKSI', '<=', $copy->ID_CP_KOLEKSI);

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

    private function isOpenStatus(?string $status): bool
    {
        return in_array(
            $this->normalizeStatus($status),
            ['menunggu', 'booked', 'booking', 'siap diambil'],
            true
        );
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
}
