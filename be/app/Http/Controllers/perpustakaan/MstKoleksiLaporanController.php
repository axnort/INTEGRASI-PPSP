<?php

namespace App\Http\Controllers\perpustakaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\perpustakaan\IndexKoleksiLaporanRequest;
use App\Http\Requests\perpustakaan\StoreKoleksiLaporanRequest;
use App\Http\Requests\perpustakaan\UpdateKoleksiLaporanRequest;
use App\Http\Resources\perpustakaan\MstKoleksiLaporanCollection;
use App\Http\Resources\perpustakaan\MstKoleksiLaporanResource;
use App\Models\CpKoleksi;
use App\Models\MstKoleksiLaporan;
use App\Models\PklSiswa;
use App\Models\TrBooking;
use App\Models\TrPeminjaman;
use App\Models\TrPemusnahanBuku;
use App\Responses\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class MstKoleksiLaporanController extends Controller
{
    public function index(IndexKoleksiLaporanRequest $request): JsonResponse
    {
        $data = $request->validated();

        $query = $this->reportQuery()
            ->orderByDesc('ID_MST_LAPORAN');

        if (!empty($data['search'])) {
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

        if (array_key_exists('is_delete', $data)) {
            $query->where('IS_DELETE', (int) $data['is_delete']);
        }

        $items = $query->get()->each(
            fn (MstKoleksiLaporan $report) => $this->appendMetadata($report)
        );

        if ($items->isEmpty()) {
            return ApiResponse::success([], 'Data koleksi laporan tidak ditemukan');
        }

        return ApiResponse::success(
            new MstKoleksiLaporanCollection($items),
            'Data koleksi laporan berhasil diambil'
        );
    }

    public function show(int $id): JsonResponse
    {
        $report = $this->findReport($id);

        if (!$report) {
            return ApiResponse::notFound('Data koleksi laporan tidak ditemukan');
        }

        return ApiResponse::success(
            new MstKoleksiLaporanResource($this->appendMetadata($report)),
            'Detail koleksi laporan berhasil diambil'
        );
    }

    public function pklSiswaOptions(): JsonResponse
    {
        $items = PklSiswa::query()
            ->with(['siswa', 'karyawan'])
            ->whereRaw('LOWER(TRIM(STATUS_PKL_SISWA)) = ?', ['laporan terverifikasi'])
            ->whereNotNull('JUDUL_LAPORAN_PKL')
            ->whereDoesntHave('koleksiLaporan', function (Builder $query) {
                $query->where('IS_DELETE', false);
            })
            ->orderBy('ID_PKL_SISWA')
            ->get()
            ->map(function (PklSiswa $pkl) {
                return [
                    'id_pkl_siswa' => $pkl->ID_PKL_SISWA,
                    'id_siswa_tetap' => $pkl->ID_SISWA_TETAP,
                    'nama_siswa' => $pkl->siswa?->NAMA_SISWA_TETAP,
                    'nisn_siswa' => $pkl->siswa?->NISN_SISWA,
                    'judul_laporan_pkl' => $pkl->JUDUL_LAPORAN_PKL,
                    'status_pkl_siswa' => $pkl->STATUS_PKL_SISWA,
                    'nilai_pkl' => $pkl->NILAI_PKL,
                    'link_laporan_pkl' => $pkl->LINK_LAPORAN_PKL,
                    'label' => $pkl->ID_PKL_SISWA . ' - ' . $pkl->JUDUL_LAPORAN_PKL,
                ];
            })
            ->values();

        return ApiResponse::success($items, 'Pilihan PKL siswa berhasil diambil');
    }

    public function store(StoreKoleksiLaporanRequest $request): JsonResponse
    {
        $data = $request->validated();
        $jumlahCopy = (int) ($data['JUMLAH_COPY'] ?? 1);
        $isDelete = (bool) ($data['IS_DELETE'] ?? false);

        $report = DB::transaction(function () use ($data, $jumlahCopy, $isDelete) {
            $reportId = $this->nextId(MstKoleksiLaporan::query(), 'ID_MST_LAPORAN');

            $report = MstKoleksiLaporan::create([
                'ID_MST_LAPORAN' => $reportId,
                'ID_PKL_SISWA' => $data['ID_PKL_SISWA'],
                'IS_DELETE' => $isDelete,
            ]);

            $nextCopyId = $this->nextId(CpKoleksi::query(), 'ID_CP_KOLEKSI');
            $status = $isDelete ? 'Tidak Tersedia' : 'Tersedia';

            for ($index = 0; $index < $jumlahCopy; $index++) {
                CpKoleksi::create([
                    'ID_CP_KOLEKSI' => $nextCopyId + $index,
                    'ISBN' => null,
                    'ID_MST_LAPORAN' => $reportId,
                    'STATUS_BUKU' => $status,
                ]);
            }

            return $report;
        });

        $report = $this->findReport($report->ID_MST_LAPORAN);

        return ApiResponse::success(
            new MstKoleksiLaporanResource($this->appendMetadata($report)),
            'Data koleksi laporan berhasil disimpan',
            201
        );
    }

    public function update(UpdateKoleksiLaporanRequest $request, int $id): JsonResponse
    {
        $report = MstKoleksiLaporan::find($id);

        if (!$report) {
            return ApiResponse::notFound('Data koleksi laporan tidak ditemukan');
        }

        $isDelete = (bool) $request->validated('IS_DELETE');

        if ($isDelete && !$report->IS_DELETE && $this->hasActiveLoan($report)) {
            return ApiResponse::error(
                'Koleksi laporan tidak dapat dinonaktifkan karena masih dipinjam.',
                409
            );
        }

        DB::transaction(function () use ($report, $isDelete) {
            $report->update([
                'IS_DELETE' => $isDelete,
            ]);

            $fromStatus = $isDelete ? 'Tersedia' : 'Tidak Tersedia';
            $toStatus = $isDelete ? 'Tidak Tersedia' : 'Tersedia';

            $report->cpKoleksi()
                ->whereRaw('LOWER(TRIM(STATUS_BUKU)) = ?', [strtolower($fromStatus)])
                ->update(['STATUS_BUKU' => $toStatus]);
        });

        $report = $this->findReport($id);

        return ApiResponse::success(
            new MstKoleksiLaporanResource($this->appendMetadata($report)),
            'Data koleksi laporan berhasil diperbarui'
        );
    }

    public function destroy(int $id): JsonResponse
    {
        $report = MstKoleksiLaporan::with('cpKoleksi')->find($id);

        if (!$report) {
            return ApiResponse::notFound('Data koleksi laporan tidak ditemukan');
        }

        $copyIds = $report->cpKoleksi->pluck('ID_CP_KOLEKSI');

        if ($this->hasTransactionHistory($copyIds->all())) {
            return ApiResponse::error(
                'Data tidak dapat dihapus karena copy laporan memiliki riwayat transaksi.',
                422
            );
        }

        DB::transaction(function () use ($report, $copyIds) {
            CpKoleksi::whereIn('ID_CP_KOLEKSI', $copyIds)->delete();
            $report->delete();
        });

        return ApiResponse::success(null, 'Data koleksi laporan berhasil dihapus');
    }

    private function reportQuery(): Builder
    {
        return MstKoleksiLaporan::query()
            ->with([
                'pklSiswa.siswa',
                'pklSiswa.karyawan',
                'primaryCpKoleksi',
                'cpKoleksi',
            ])
            ->withCount([
                'cpKoleksi as total_copy_count',
                'cpKoleksi as available_copy_count' => function (Builder $query) {
                    $query->whereRaw('LOWER(TRIM(STATUS_BUKU)) = ?', ['tersedia']);
                },
            ]);
    }

    private function findReport(int $id): ?MstKoleksiLaporan
    {
        return $this->reportQuery()
            ->where('ID_MST_LAPORAN', $id)
            ->first();
    }

    private function appendMetadata(MstKoleksiLaporan $report): MstKoleksiLaporan
    {
        $primaryCopy = $report->primaryCpKoleksi;
        $availableCopyCount = $report->IS_DELETE
            ? 0
            : (int) ($report->available_copy_count ?? 0);

        $report->setAttribute(
            'judul_laporan',
            $report->pklSiswa?->JUDUL_LAPORAN_PKL
                ?? "Laporan PKL #{$report->ID_MST_LAPORAN}"
        );
        $report->setAttribute(
            'keterangan_laporan',
            $report->pklSiswa?->STATUS_PKL_SISWA
                ? 'Status PKL: ' . $report->pklSiswa->STATUS_PKL_SISWA
                : null
        );
        $report->setAttribute(
            'status_buku',
            $report->IS_DELETE ? 'Tidak Tersedia' : $primaryCopy?->STATUS_BUKU
        );
        $report->setAttribute('id_cp_koleksi', $primaryCopy?->ID_CP_KOLEKSI);
        $report->setAttribute('available_copy_count', $availableCopyCount);
        $report->setAttribute('is_available', $availableCopyCount > 0);

        return $report;
    }

    private function hasActiveLoan(MstKoleksiLaporan $report): bool
    {
        $copyIds = $report->cpKoleksi()->pluck('ID_CP_KOLEKSI');

        if ($copyIds->isEmpty()) {
            return false;
        }

        return TrPeminjaman::query()
            ->whereIn('ID_CP_KOLEKSI', $copyIds)
            ->activeCirculation()
            ->exists();
    }

    private function hasTransactionHistory(array $copyIds): bool
    {
        if ($copyIds === []) {
            return false;
        }

        return TrPeminjaman::whereIn('ID_CP_KOLEKSI', $copyIds)->exists()
            || TrBooking::whereIn('ID_CP_KOLEKSI', $copyIds)->exists()
            || TrPemusnahanBuku::whereIn('ID_CP_KOLEKSI', $copyIds)->exists();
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
