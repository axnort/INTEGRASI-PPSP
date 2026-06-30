<?php

namespace App\Http\Controllers\perpustakaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\perpustakaan\DownloadPemusnahanRequest;
use App\Http\Requests\perpustakaan\IndexPemusnahanRequest;
use App\Http\Requests\perpustakaan\StorePemusnahanRequest;
use App\Http\Requests\perpustakaan\UpdatePemusnahanRequest;
use App\Http\Resources\perpustakaan\TrPemusnahanBukuCollection;
use App\Http\Resources\perpustakaan\TrPemusnahanBukuResource;
use App\Models\CpKoleksi;
use App\Models\TrBooking;
use App\Models\TrPeminjaman;
use App\Models\TrPemusnahanBuku;
use App\Responses\ApiResponse;
use App\Support\PerpustakaanReportSigner;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class TrPemusnahanBukuController extends Controller
{
    public function index(IndexPemusnahanRequest $request): JsonResponse
    {
        $data = $request->validated();
        $query = $this->destructionQuery();

        if (array_key_exists('is_delete', $data)) {
            $query->where('IS_DELETE', (int) $data['is_delete']);
        }

        if (! empty($data['tanggal_awal'])) {
            $query->whereDate('TGL_PEMUSNAHAN_BUKU', '>=', $data['tanggal_awal']);
        }

        if (! empty($data['tanggal_akhir'])) {
            $query->whereDate('TGL_PEMUSNAHAN_BUKU', '<=', $data['tanggal_akhir']);
        }

        if (! empty($data['id_cp_koleksi'])) {
            $query->where('ID_CP_KOLEKSI', $data['id_cp_koleksi']);
        }

        if (! empty($data['isbn'])) {
            $query->whereHas('cpKoleksi', function (Builder $copyQuery) use ($data) {
                $copyQuery->where('ISBN', 'like', '%'.trim($data['isbn']).'%');
            });
        }

        if (! empty($data['judul'])) {
            $search = trim($data['judul']);

            $query->where(function (Builder $builder) use ($search) {
                $builder
                    ->whereHas('cpKoleksi.mstKoleksiBuku', function (Builder $bookQuery) use ($search) {
                        $bookQuery->where('JUDUL_KOLEKSI', 'like', "%{$search}%");
                    })
                    ->orWhereHas(
                        'cpKoleksi.mstKoleksiLaporan.pklSiswa',
                        function (Builder $reportQuery) use ($search) {
                            $reportQuery->where('JUDUL_LAPORAN_PKL', 'like', "%{$search}%");
                        }
                    );
            });
        }

        if (! empty($data['pengarang'])) {
            $query->whereHas('cpKoleksi.mstKoleksiBuku', function (Builder $bookQuery) use ($data) {
                $bookQuery->where('PENGARANG', 'like', '%'.trim($data['pengarang']).'%');
            });
        }

        $items = $query
            ->orderByDesc('TGL_PEMUSNAHAN_BUKU')
            ->orderByDesc('ID_PEMUSNAHAN_BUKU')
            ->get();

        if ($items->isEmpty()) {
            return ApiResponse::success([], 'Data pemusnahan tidak ditemukan');
        }

        return ApiResponse::success(
            new TrPemusnahanBukuCollection($items),
            'Data pemusnahan berhasil diambil'
        );
    }

    public function show(int $id): JsonResponse
    {
        $pemusnahan = $this->destructionQuery()->find($id);

        if (! $pemusnahan) {
            return ApiResponse::notFound('Data pemusnahan tidak ditemukan');
        }

        return ApiResponse::success(
            new TrPemusnahanBukuResource($pemusnahan),
            'Detail pemusnahan berhasil diambil'
        );
    }

    public function store(StorePemusnahanRequest $request): JsonResponse
    {
        $data = $request->validated();

        $result = DB::transaction(function () use ($data) {
            $copy = CpKoleksi::query()
                ->with(['mstKoleksiBuku', 'mstKoleksiLaporan.pklSiswa'])
                ->lockForUpdate()
                ->find($data['ID_CP_KOLEKSI']);

            if (! $copy || ! $this->isDestructionCandidate($copy)) {
                return ApiResponse::error(
                    'Hanya koleksi berstatus Rusak atau Hilang yang dapat dicatat.',
                    422
                );
            }

            if ($this->hasActiveTransaction((int) $copy->ID_CP_KOLEKSI)) {
                return ApiResponse::error(
                    'Koleksi masih memiliki peminjaman atau booking aktif.',
                    409
                );
            }

            $alreadyExists = TrPemusnahanBuku::query()
                ->where('ID_CP_KOLEKSI', $copy->ID_CP_KOLEKSI)
                ->where('IS_DELETE', false)
                ->exists();

            if ($alreadyExists) {
                return ApiResponse::error(
                    'Koleksi sudah tercatat dalam data pemusnahan.',
                    409
                );
            }

            $pemusnahan = TrPemusnahanBuku::query()->create([
                'ID_PEMUSNAHAN_BUKU' => $this->nextId(),
                'ID_CP_KOLEKSI' => $copy->ID_CP_KOLEKSI,
                'KET_PEMUSNAHAN_BUKU' => $data['KET_PEMUSNAHAN_BUKU'],
                'TGL_PEMUSNAHAN_BUKU' => $data['TGL_PEMUSNAHAN_BUKU'],
                'IS_DELETE' => false,
            ]);

            $copy->update(['STATUS_BUKU' => 'Dimusnahkan']);

            return $pemusnahan;
        });

        if ($result instanceof JsonResponse) {
            return $result;
        }

        return ApiResponse::success(
            new TrPemusnahanBukuResource(
                $this->destructionQuery()->find($result->ID_PEMUSNAHAN_BUKU)
            ),
            'Data pemusnahan berhasil disimpan',
            201
        );
    }

    public function update(UpdatePemusnahanRequest $request, int $id): JsonResponse
    {
        $pemusnahan = TrPemusnahanBuku::query()->find($id);

        if (! $pemusnahan) {
            return ApiResponse::notFound('Data pemusnahan tidak ditemukan');
        }

        $pemusnahan->update($request->validated());

        return ApiResponse::success(
            new TrPemusnahanBukuResource($this->destructionQuery()->find($id)),
            'Data pemusnahan berhasil diperbarui'
        );
    }

    public function destroy(int $id): JsonResponse
    {
        $pemusnahan = TrPemusnahanBuku::query()->find($id);

        if (! $pemusnahan) {
            return ApiResponse::notFound('Data pemusnahan tidak ditemukan');
        }

        $pemusnahan->delete();

        return ApiResponse::success(null, 'Data pemusnahan berhasil dihapus permanen');
    }

    public function rusak(): JsonResponse
    {
        return $this->candidateResponse('rusak', 'Data koleksi rusak berhasil diambil');
    }

    public function hilang(): JsonResponse
    {
        return $this->candidateResponse('hilang', 'Data koleksi hilang berhasil diambil');
    }

    public function laporanPemusnahan(DownloadPemusnahanRequest $request)
    {
        $ids = collect(explode(',', $request->validated('ids')))
            ->map(fn (string $id) => (int) $id)
            ->unique()
            ->values();

        $items = $this->destructionQuery()
            ->where('IS_DELETE', false)
            ->whereIn('ID_PEMUSNAHAN_BUKU', $ids)
            ->orderBy('ID_PEMUSNAHAN_BUKU')
            ->get();

        if ($items->isEmpty()) {
            return ApiResponse::notFound('Data pemusnahan yang dipilih tidak ditemukan');
        }

        $tanggal = Carbon::now()->locale('id');
        $pdf = Pdf::loadView('exports.perpustakaan.pemusnahan_buku', array_merge([
            'data' => $items,
            'nomorSurat' => 'BA-PB/'.now()->format('Y/m/d'),
            'hari' => $tanggal->translatedFormat('l'),
            'tanggalAngka' => $tanggal->format('d'),
            'bulan' => $tanggal->translatedFormat('F'),
            'tahun' => $tanggal->format('Y'),
            'tanggalFull' => $tanggal->translatedFormat('d F Y'),
        ], PerpustakaanReportSigner::viewData()))->setPaper('a4', 'portrait');

        return $pdf->stream('berita-acara-pemusnahan-buku.pdf');
    }

    private function destructionQuery(): Builder
    {
        return TrPemusnahanBuku::query()->with([
            'cpKoleksi.mstKoleksiBuku.refKoleksis',
            'cpKoleksi.mstKoleksiLaporan.pklSiswa',
        ]);
    }

    private function candidateResponse(string $status, string $message): JsonResponse
    {
        $items = CpKoleksi::query()
            ->with([
                'mstKoleksiBuku.refKoleksis',
                'mstKoleksiLaporan.pklSiswa',
            ])
            ->where(function (Builder $query) use ($status) {
                $query
                    ->whereRaw('LOWER(TRIM(STATUS_BUKU)) = ?', [$status])
                    ->orWhereHas('trPeminjaman', function (Builder $loanQuery) use ($status) {
                        $loanQuery
                            ->whereNotNull('TGL_KEMBALI')
                            ->whereRaw('LOWER(TRIM(KONDISI_BUKU)) = ?', [$status])
                            ->whereNotExists(function ($newerLoanQuery) {
                                $newerLoanQuery
                                    ->selectRaw('1')
                                    ->from('tr_peminjaman as newer_returns')
                                    ->whereColumn('newer_returns.ID_CP_KOLEKSI', 'tr_peminjaman.ID_CP_KOLEKSI')
                                    ->whereNotNull('newer_returns.TGL_KEMBALI')
                                    ->where(function ($dateQuery) {
                                        $dateQuery
                                            ->whereColumn('newer_returns.TGL_KEMBALI', '>', 'tr_peminjaman.TGL_KEMBALI')
                                            ->orWhere(function ($sameDateQuery) {
                                                $sameDateQuery
                                                    ->whereColumn('newer_returns.TGL_KEMBALI', 'tr_peminjaman.TGL_KEMBALI')
                                                    ->whereColumn('newer_returns.ID_PEMINJAMAN', '>', 'tr_peminjaman.ID_PEMINJAMAN');
                                            });
                                    });
                            });
                    });
            })
            ->whereDoesntHave('trPemusnahanBuku', function (Builder $query) {
                $query->where('IS_DELETE', false);
            })
            ->orderBy('ID_CP_KOLEKSI')
            ->get()
            ->map(function (CpKoleksi $copy) use ($status) {
                if (strtolower(trim((string) $copy->STATUS_BUKU)) !== $status) {
                    $latestCondition = $this->latestReturnedCondition((int) $copy->ID_CP_KOLEKSI);

                    if (strtolower((string) $latestCondition) === $status) {
                        $copy->setAttribute('STATUS_BUKU', ucfirst($status));
                    }
                }

                return $copy;
            });

        return ApiResponse::success($items, $message);
    }

    private function isDestructionCandidate(CpKoleksi $copy): bool
    {
        $copyStatus = strtolower(trim((string) $copy->STATUS_BUKU));

        if (in_array($copyStatus, ['rusak', 'hilang'], true)) {
            return true;
        }

        return in_array(
            strtolower((string) $this->latestReturnedCondition((int) $copy->ID_CP_KOLEKSI)),
            ['rusak', 'hilang'],
            true
        );
    }

    private function latestReturnedCondition(int $copyId): ?string
    {
        return TrPeminjaman::query()
            ->where('ID_CP_KOLEKSI', $copyId)
            ->whereNotNull('TGL_KEMBALI')
            ->orderByDesc('TGL_KEMBALI')
            ->orderByDesc('ID_PEMINJAMAN')
            ->value('KONDISI_BUKU');
    }

    private function hasActiveTransaction(int $copyId): bool
    {
        $hasActiveLoan = TrPeminjaman::query()
            ->where('ID_CP_KOLEKSI', $copyId)
            ->activeCirculation()
            ->exists();

        $hasActiveBooking = TrBooking::query()
            ->where('ID_CP_KOLEKSI', $copyId)
            ->whereRaw(
                "LOWER(TRIM(STATUS_BOOKING)) IN ('menunggu', 'booked', 'booking', 'siap diambil')"
            )
            ->exists();

        return $hasActiveLoan || $hasActiveBooking;
    }

    private function nextId(): int
    {
        $currentId = TrPemusnahanBuku::query()
            ->orderByDesc('ID_PEMUSNAHAN_BUKU')
            ->lockForUpdate()
            ->value('ID_PEMUSNAHAN_BUKU');

        return ((int) $currentId) + 1;
    }
}
