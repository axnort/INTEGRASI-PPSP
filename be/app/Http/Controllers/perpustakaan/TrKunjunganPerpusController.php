<?php

namespace App\Http\Controllers\perpustakaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\perpustakaan\IndexKunjunganPerpusRequest;
use App\Http\Requests\perpustakaan\StorePresensiKunjunganPerpusRequest;
use App\Models\Kelas;
use App\Models\Siswa;
use App\Models\SiswaKelas;
use App\Models\TrKunjunganPerpus;
use App\Responses\ApiResponse;
use App\Support\PerpustakaanReportSigner;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class TrKunjunganPerpusController extends Controller
{
    private const TIMEZONE = 'Asia/Jakarta';

    public function index(IndexKunjunganPerpusRequest $request): JsonResponse
    {
        $data = $request->validated();
        $search = trim((string) ($data['search'] ?? ''));
        $sortBy = $data['sort_by'] ?? 'START_KUNJUNGAN';
        $sortDirection = strtolower($data['sort_direction'] ?? 'desc');
        $sortDirection = in_array($sortDirection, ['asc', 'desc'], true)
            ? $sortDirection
            : 'desc';

        $kunjunganTable = (new TrKunjunganPerpus)->getTable();
        $siswaTable = (new Siswa)->getTable();
        $siswaKelasTable = (new SiswaKelas)->getTable();

        $sortColumns = [
            'ID_KUNJUNGAN' => "{$kunjunganTable}.ID_KUNJUNGAN",
            'START_KUNJUNGAN' => "{$kunjunganTable}.START_KUNJUNGAN",
            'END_KUNJUNGAN' => "{$kunjunganTable}.END_KUNJUNGAN",
            'nama' => "{$siswaTable}.NAMA_SISWA_TETAP",
            'nisn' => "{$siswaTable}.NISN_SISWA",
        ];

        $query = TrKunjunganPerpus::query()
            ->with('mstSiswa')
            ->select("{$kunjunganTable}.*");

        if (! empty($data['tanggal'])) {
            $query->whereDate("{$kunjunganTable}.START_KUNJUNGAN", $data['tanggal']);
        }

        if (! empty($data['id_kelas'])) {
            $query->whereExists(function ($subquery) use (
                $data,
                $kunjunganTable,
                $siswaKelasTable
            ) {
                $subquery
                    ->selectRaw('1')
                    ->from($siswaKelasTable)
                    ->whereColumn(
                        "{$siswaKelasTable}.ID_SISWA_TETAP",
                        "{$kunjunganTable}.ID_SISWA_TETAP"
                    )
                    ->where("{$siswaKelasTable}.ID_KELAS", $data['id_kelas']);
            });
        }

        if ($search !== '') {
            $query->where(function (Builder $query) use ($search, $kunjunganTable) {
                $query
                    ->where("{$kunjunganTable}.ID_KUNJUNGAN", 'like', "%{$search}%")
                    ->orWhereHas('mstSiswa', function (Builder $query) use ($search) {
                        $query
                            ->where('NAMA_SISWA_TETAP', 'like', "%{$search}%")
                            ->orWhere('NISN_SISWA', 'like', "%{$search}%");
                    });
            });
        }

        if (in_array($sortBy, ['nama', 'nisn'], true)) {
            $query->leftJoin(
                $siswaTable,
                "{$siswaTable}.ID_SISWA_TETAP",
                '=',
                "{$kunjunganTable}.ID_SISWA_TETAP"
            );
        }

        $perPage = max(1, min((int) ($data['per_page'] ?? 10), 100));
        $kunjungan = $query
            ->orderBy($sortColumns[$sortBy] ?? $sortColumns['START_KUNJUNGAN'], $sortDirection)
            ->paginate($perPage);

        return ApiResponse::success($kunjungan, 'Data kunjungan perpustakaan berhasil diambil.');
    }

    public function presensiMasuk(StorePresensiKunjunganPerpusRequest $request): JsonResponse
    {
        $siswa = $this->findSiswa($request->validated('nisn'));

        if (! $siswa) {
            return ApiResponse::notFound('Barcode atau NISN tidak dikenali.');
        }

        return DB::transaction(function () use ($siswa) {
            if ($this->kunjunganAktifHariIni((int) $siswa->ID_SISWA_TETAP, true)) {
                return ApiResponse::error(
                    'Siswa sudah melakukan presensi masuk dan belum presensi keluar.',
                    422,
                    ['siswa' => $siswa]
                );
            }

            $kunjungan = TrKunjunganPerpus::query()->create([
                'ID_KUNJUNGAN' => $this->nextKunjunganId(),
                'ID_SISWA_TETAP' => $siswa->ID_SISWA_TETAP,
                'START_KUNJUNGAN' => Carbon::now(self::TIMEZONE),
                'END_KUNJUNGAN' => null,
            ]);

            return ApiResponse::success([
                'siswa' => $siswa,
                'kunjungan' => $kunjungan->load('mstSiswa'),
            ], 'Presensi masuk berhasil dicatat.', 201);
        });
    }

    public function presensiKeluar(StorePresensiKunjunganPerpusRequest $request): JsonResponse
    {
        $siswa = $this->findSiswa($request->validated('nisn'));

        if (! $siswa) {
            return ApiResponse::notFound('Barcode atau NISN tidak dikenali.');
        }

        return DB::transaction(function () use ($siswa) {
            $kunjungan = $this->kunjunganAktifHariIni(
                (int) $siswa->ID_SISWA_TETAP,
                true
            );

            if (! $kunjungan) {
                return ApiResponse::error(
                    'Siswa belum melakukan presensi masuk hari ini atau sudah presensi keluar.',
                    422,
                    ['siswa' => $siswa]
                );
            }

            $kunjungan->update([
                'END_KUNJUNGAN' => Carbon::now(self::TIMEZONE),
            ]);

            return ApiResponse::success([
                'siswa' => $siswa,
                'kunjungan' => $kunjungan->refresh()->load('mstSiswa'),
            ], 'Presensi keluar berhasil dicatat.');
        });
    }

    public function kelas(): JsonResponse
    {
        $kelas = Kelas::query()
            ->where('IS_DELETE', false)
            ->orderBy('KODE_KELAS')
            ->get(['ID_KELAS', 'KODE_KELAS']);

        return ApiResponse::success($kelas, 'Data kelas berhasil diambil.');
    }

    public function siswaByNisn(string $nisn): JsonResponse
    {
        $siswa = $this->findSiswa($nisn);

        if (! $siswa) {
            return ApiResponse::notFound('Siswa tidak ditemukan.');
        }

        return ApiResponse::success($siswa, 'Data siswa berhasil diambil.');
    }

    public function laporanDistribusiHari(Request $request): Response
    {
        $validated = $request->validate([
            'tanggal' => ['required', 'date'],
        ]);
        $tanggal = Carbon::parse($validated['tanggal'], self::TIMEZONE);
        $data = TrKunjunganPerpus::query()
            ->with('mstSiswa')
            ->whereDate('START_KUNJUNGAN', $tanggal->toDateString())
            ->orderBy('START_KUNJUNGAN')
            ->get();

        Carbon::setLocale('id');

        return Pdf::loadView('exports.perpustakaan.distribusi_kunjungan_hari', array_merge([
            'data' => $data,
            'tahunAjaran' => $this->tahunAjaran($tanggal),
            'hariTanggal' => $tanggal->translatedFormat('l, d F Y'),
        ], PerpustakaanReportSigner::viewData()))->setPaper('a4', 'portrait')
            ->download("laporan-distribusi-kunjungan-{$tanggal->toDateString()}.pdf");
    }

    public function laporanDistribusiKelas(Request $request): Response
    {
        $validated = $request->validate([
            'tanggal' => ['required', 'date'],
            'id_kelas' => ['nullable', 'integer', 'exists:mst_kelas,ID_KELAS'],
        ]);
        $tanggal = Carbon::parse($validated['tanggal'], self::TIMEZONE);
        $kelasTable = (new Kelas)->getTable();
        $siswaKelasTable = (new SiswaKelas)->getTable();
        $siswaTable = (new Siswa)->getTable();
        $kunjunganTable = (new TrKunjunganPerpus)->getTable();

        $data = DB::table($kelasTable)
            ->join(
                $siswaKelasTable,
                "{$kelasTable}.ID_KELAS",
                '=',
                "{$siswaKelasTable}.ID_KELAS"
            )
            ->join(
                $siswaTable,
                "{$siswaKelasTable}.ID_SISWA_TETAP",
                '=',
                "{$siswaTable}.ID_SISWA_TETAP"
            )
            ->join(
                $kunjunganTable,
                "{$siswaTable}.ID_SISWA_TETAP",
                '=',
                "{$kunjunganTable}.ID_SISWA_TETAP"
            )
            ->whereDate("{$kunjunganTable}.START_KUNJUNGAN", $tanggal->toDateString())
            ->where("{$kelasTable}.IS_DELETE", false)
            ->when(
                $validated['id_kelas'] ?? null,
                fn ($query, $idKelas) => $query->where("{$kelasTable}.ID_KELAS", $idKelas)
            )
            ->selectRaw(
                "{$kelasTable}.KODE_KELAS as kelas, ".
                "COUNT({$kunjunganTable}.ID_KUNJUNGAN) as jumlah_kunjungan"
            )
            ->groupBy("{$kelasTable}.ID_KELAS", "{$kelasTable}.KODE_KELAS")
            ->orderByDesc('jumlah_kunjungan')
            ->get();

        Carbon::setLocale('id');

        return Pdf::loadView('exports.perpustakaan.distribusi_kunjungan_kelas', array_merge([
            'data' => $data,
            'tahunAjaran' => $this->tahunAjaran($tanggal),
            'hariTanggal' => $tanggal->translatedFormat('l, d F Y'),
        ], PerpustakaanReportSigner::viewData()))->setPaper('a4', 'portrait')
            ->download("laporan-distribusi-kunjungan-kelas-{$tanggal->toDateString()}.pdf");
    }

    public function laporanRekapBulanan(Request $request): Response
    {
        $validated = $request->validate([
            'tahun' => ['required', 'integer', 'min:2000', 'max:2100'],
        ]);
        $tahun = (int) $validated['tahun'];
        $visits = TrKunjunganPerpus::query()
            ->selectRaw('MONTH(START_KUNJUNGAN) as bulan_num, COUNT(*) as jumlah')
            ->whereYear('START_KUNJUNGAN', $tahun)
            ->groupBy('bulan_num')
            ->pluck('jumlah', 'bulan_num');

        Carbon::setLocale('id');
        $data = collect(range(1, 12))->map(fn (int $bulan) => [
            'bulan' => Carbon::create($tahun, $bulan, 1)->translatedFormat('F'),
            'jumlah' => (int) ($visits[$bulan] ?? 0),
        ])->all();

        return Pdf::loadView('exports.perpustakaan.jumlah_kunjungan_bulanan', array_merge([
            'data' => $data,
            'tahunAjaran' => $this->tahunAjaran(Carbon::create($tahun, 7, 1)),
            'tahun' => $tahun,
        ], PerpustakaanReportSigner::viewData()))->setPaper('a4', 'portrait')
            ->download("laporan-rekap-kunjungan-{$tahun}.pdf");
    }

    private function findSiswa(string $nisn): ?Siswa
    {
        $nisn = trim($nisn);

        if (! ctype_digit($nisn) || strlen($nisn) !== 10) {
            return null;
        }

        return Siswa::query()
            ->where(function (Builder $query) {
                $query
                    ->where('IS_DELETE', false)
                    ->orWhereNull('IS_DELETE');
            })
            ->where('NISN_SISWA', $nisn)
            ->first();
    }

    private function kunjunganAktifHariIni(
        int $idSiswa,
        bool $lockForUpdate = false
    ): ?TrKunjunganPerpus {
        $query = TrKunjunganPerpus::query()
            ->where('ID_SISWA_TETAP', $idSiswa)
            ->whereDate('START_KUNJUNGAN', Carbon::now(self::TIMEZONE)->toDateString())
            ->whereNull('END_KUNJUNGAN')
            ->latest('START_KUNJUNGAN');

        if ($lockForUpdate) {
            $query->lockForUpdate();
        }

        return $query->first();
    }

    private function nextKunjunganId(): int
    {
        $lastId = TrKunjunganPerpus::query()
            ->orderByDesc('ID_KUNJUNGAN')
            ->lockForUpdate()
            ->value('ID_KUNJUNGAN');

        return ((int) $lastId) + 1;
    }

    private function tahunAjaran(Carbon $tanggal): string
    {
        return $tanggal->month >= 7
            ? $tanggal->year.'/'.($tanggal->year + 1)
            : ($tanggal->year - 1).'/'.$tanggal->year;
    }
}
