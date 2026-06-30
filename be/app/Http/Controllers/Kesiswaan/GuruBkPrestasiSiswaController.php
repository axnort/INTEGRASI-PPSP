<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kesiswaan\StorePrestasiSiswaRequest;
use App\Models\KategoriPrestasi;
use App\Models\PrestasiPelanggaranSiswa;
use App\Models\ReferensiPrestasi;
use App\Models\Siswa;
use App\Responses\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GuruBkPrestasiSiswaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $kategoriId = $request->integer('kategori_id');
        $perPage = $request->integer('per_page', 10);
        $allowedPerPageOptions = [10, 25, 50, 100];

        if (!in_array($perPage, $allowedPerPageOptions, true)) {
            $perPage = 10;
        }

        $query = $this->prestasiQuery($search, $kategoriId);
        $studentQuery = $this->siswaPrestasiQuery($search, $kategoriId);

        $ringkasan = [
            'total_data' => (clone $query)->count(),
            'total_poin_prestasi' => (int) (clone $query)->sum('POIN_PRESTASI_SISWA'),
            'total_siswa' => (clone $studentQuery)->count(),
        ];

        $data = $studentQuery
            ->orderByDesc('latest_prestasi_id')
            ->orderBy('NAMA_SISWA_TETAP')
            ->paginate($perPage);

        return ApiResponse::success([
            'data' => collect($data->items())
                ->map(fn (Siswa $item) => $this->formatSiswaPrestasiSummary($item))
                ->values(),
            'meta' => [
                'page' => $data->currentPage(),
                'pages' => $data->lastPage(),
                'per_page' => $data->perPage(),
                'total' => $data->total(),
            ],
            'ringkasan' => $ringkasan,
            'filters' => [
                'kategori' => KategoriPrestasi::query()
                    ->orderBy('ID_REF_KAT_PRESTASI')
                    ->get(['ID_REF_KAT_PRESTASI as id', 'NAMA_KAT_PRESTASI as label']),
            ],
        ], 'Data prestasi siswa berhasil dimuat');
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $kategoriId = $request->integer('kategori_id');

        $siswa = $this->siswaPrestasiQuery(kategoriId: $kategoriId)
            ->where('ID_SISWA_TETAP', $id)
            ->firstOrFail();

        $riwayatQuery = $siswa->prestasiPelanggaranSiswas()
            ->with(['tahunAjaran', 'referensiPrestasi.kategoriPrestasi'])
            ->whereNotNull('NAMA_PRESTASI_SISWA')
            ->where('NAMA_PRESTASI_SISWA', '!=', '')
            ->when($kategoriId, function ($query) use ($kategoriId) {
                $query->whereIn('NAMA_PRESTASI_SISWA', function ($sub) use ($kategoriId) {
                    $sub->select('NAMA_PRESTASI')
                        ->from('ref_prestasi')
                        ->join('ref_kategori_prestasi', 'ref_prestasi.JENIS_PRESTASI', '=', 'ref_kategori_prestasi.NAMA_KAT_PRESTASI')
                        ->where('ref_kategori_prestasi.ID_REF_KAT_PRESTASI', $kategoriId);
                });
            })
            ->orderByDesc('ID_PRESTASI_PELANGGARAN_SISWA');

        return ApiResponse::success([
            'data' => [
                ...$this->formatSiswaPrestasiSummary($siswa),
                'riwayat_prestasi' => $this->formatPrestasiHistoryCollection($riwayatQuery->get()),
            ],
        ], 'Detail prestasi siswa berhasil dimuat');
    }

    public function store(StorePrestasiSiswaRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $siswa = Siswa::query()
            ->with(['siswaKelas.kelas.tingkat', 'programKeahlian'])
            ->where('ID_SISWA_TETAP', $validated['ID_SISWA_TERCATAT'])
            ->whereNull('TAHUN_LULUS')
            ->firstOrFail();

        $referensiPrestasi = ReferensiPrestasi::query()
            ->with('kategoriPrestasi')
            ->where('ID_REF_PRESTASI', $validated['ID_REF_PRESTASI'])
            ->firstOrFail();

        $kodeTa = $siswa->siswaKelas
            ->sortByDesc('ID_SISWA_KELAS')
            ->first()?->KODE_TA ?? $siswa->KODE_TA;

        if (!$kodeTa) {
            return ApiResponse::error('Tahun ajaran siswa tidak ditemukan', 422);
        }

        try {
            $item = PrestasiPelanggaranSiswa::create([
                'KODE_TA' => $kodeTa,
                'ID_SISWA_TERCATAT' => $siswa->ID_SISWA_TETAP,
                'NAMA_PRESTASI_SISWA' => $referensiPrestasi->NAMA_PRESTASI,
                'POIN_PRESTASI_SISWA' => $referensiPrestasi->POIN_PRESTASI,
                'NAMA_PELANGGARAN_SISWA' => null,
                'POIN_PELANGGARAN' => null,
            ]);
        } catch (QueryException) {
            return ApiResponse::error('Poin prestasi siswa gagal dicatat', 500);
        }

        $item->load([
            'tahunAjaran',
            'siswa.siswaKelas.kelas.tingkat',
            'referensiPrestasi.kategoriPrestasi',
        ]);

        return ApiResponse::success(
            $this->formatPrestasiSiswa($item),
            'Poin prestasi siswa berhasil dicatat',
            201
        );
    }

    public function destroy(int $id): JsonResponse
    {
        $item = $this->basePrestasiQuery()
            ->where('ID_PRESTASI_PELANGGARAN_SISWA', $id)
            ->firstOrFail();

        try {
            $item->delete();
        } catch (QueryException) {
            return ApiResponse::error('Poin prestasi siswa gagal dihapus', 500);
        }

        return ApiResponse::success(null, 'Poin prestasi siswa berhasil dihapus');
    }

    public function lookupSiswa(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));

        if ($search === '') {
            return ApiResponse::success(['data' => []], 'Data siswa berhasil dimuat');
        }

        $siswa = Siswa::query()
            ->with(['siswaKelas.kelas.tingkat', 'programKeahlian'])
            ->where('NISN_SISWA', $search)
            ->whereNull('TAHUN_LULUS')
            ->first();

        return ApiResponse::success([
            'data' => $siswa ? [$this->formatSiswaLookup($siswa)] : [],
        ], 'Data siswa berhasil dimuat');
    }

    private function prestasiQuery(string $search = '', ?int $kategoriId = null): Builder
    {
        return $this->basePrestasiQuery()
            ->when($search !== '', function ($query) use ($search) {
                $query->whereHas('siswa', function ($siswaQuery) use ($search) {
                    $siswaQuery->where('NAMA_SISWA_TETAP', 'like', '%' . $search . '%')
                        ->orWhere('NISN_SISWA', 'like', '%' . $search . '%');
                });
            })
            ->when($kategoriId, function ($query) use ($kategoriId) {
                $query->whereIn('NAMA_PRESTASI_SISWA', function ($sub) use ($kategoriId) {
                    $sub->select('NAMA_PRESTASI')
                        ->from('ref_prestasi')
                        ->join('ref_kategori_prestasi', 'ref_prestasi.JENIS_PRESTASI', '=', 'ref_kategori_prestasi.NAMA_KAT_PRESTASI')
                        ->where('ref_kategori_prestasi.ID_REF_KAT_PRESTASI', $kategoriId);
                });
            });
    }

    private function siswaPrestasiQuery(string $search = '', ?int $kategoriId = null): Builder
    {
        $constraint = function ($query) use ($kategoriId) {
            $query->whereNotNull('NAMA_PRESTASI_SISWA')
                ->where('NAMA_PRESTASI_SISWA', '!=', '')
                ->when($kategoriId, function ($q) use ($kategoriId) {
                    $q->whereIn('NAMA_PRESTASI_SISWA', function ($sub) use ($kategoriId) {
                        $sub->select('NAMA_PRESTASI')
                            ->from('ref_prestasi')
                            ->join('ref_kategori_prestasi', 'ref_prestasi.JENIS_PRESTASI', '=', 'ref_kategori_prestasi.NAMA_KAT_PRESTASI')
                            ->where('ref_kategori_prestasi.ID_REF_KAT_PRESTASI', $kategoriId);
                    });
                });
        };

        return Siswa::query()
            ->whereNull('TAHUN_LULUS')
            ->with([
                'siswaKelas.kelas.tingkat',
                'programKeahlian',
                'prestasiPelanggaranSiswas' => function ($query) use ($constraint) {
                    $constraint($query);
                    $query->with(['tahunAjaran', 'referensiPrestasi.kategoriPrestasi'])
                        ->orderByDesc('ID_PRESTASI_PELANGGARAN_SISWA');
                },
            ])
            ->withCount(['prestasiPelanggaranSiswas as total_data_prestasi' => $constraint])
            ->withSum(['prestasiPelanggaranSiswas as total_poin_prestasi' => $constraint], 'POIN_PRESTASI_SISWA')
            ->withMax(['prestasiPelanggaranSiswas as latest_prestasi_id' => $constraint], 'ID_PRESTASI_PELANGGARAN_SISWA')
            ->whereHas('prestasiPelanggaranSiswas', $constraint)
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($subQuery) use ($search) {
                    $subQuery->where('NAMA_SISWA_TETAP', 'like', '%' . $search . '%')
                        ->orWhere('NISN_SISWA', 'like', '%' . $search . '%');
                });
            });
    }

    private function basePrestasiQuery(): Builder
    {
        return PrestasiPelanggaranSiswa::query()
            ->with([
                'tahunAjaran',
                'siswa.siswaKelas.kelas.tingkat',
                'referensiPrestasi.kategoriPrestasi',
            ])
            ->whereNotNull('NAMA_PRESTASI_SISWA')
            ->where('NAMA_PRESTASI_SISWA', '!=', '');
    }

    private function formatSiswaPrestasiSummary(Siswa $siswa): array
    {
        $latestSiswaKelas = $siswa->siswaKelas->sortByDesc('ID_SISWA_KELAS')->first();
        $kelas = $latestSiswaKelas?->kelas;
        $tingkat = $kelas?->tingkat;

        return [
            'ID_SISWA_TETAP' => $siswa->ID_SISWA_TETAP,
            'NAMA_SISWA_TETAP' => $siswa->NAMA_SISWA_TETAP,
            'NISN_SISWA' => $siswa->NISN_SISWA,
            'JURUSAN' => $siswa->programKeahlian?->NAMA_PROG_KEAHLIAN,
            'total_data_prestasi' => (int) ($siswa->total_data_prestasi ?? 0),
            'total_poin_prestasi' => (int) ($siswa->total_poin_prestasi ?? 0),
            'kelas' => $kelas ? [
                'ID_KELAS' => $kelas->ID_KELAS,
                'KODE_KELAS' => $kelas->KODE_KELAS,
            ] : null,
            'tingkat' => $tingkat ? [
                'ID_TINGKAT' => $tingkat->ID_TINGKAT,
                'NAMA_TINGKATAN' => $tingkat->NAMA_TINGKATAN,
            ] : null,
        ];
    }

    private function formatPrestasiSiswa(PrestasiPelanggaranSiswa $item): array
    {
        $siswa = $item->siswa;
        $latestSiswaKelas = $siswa?->siswaKelas?->sortByDesc('ID_SISWA_KELAS')->first();
        $kelas = $latestSiswaKelas?->kelas;
        $tingkat = $kelas?->tingkat;
        $kategoriPrestasi = $item->referensiPrestasi?->kategoriPrestasi;

        return [
            'ID_PRESTASI_PELANGGARAN_SISWA' => $item->ID_PRESTASI_PELANGGARAN_SISWA,
            'KODE_TA' => $item->KODE_TA,
            'NAMA_PRESTASI_SISWA' => $item->NAMA_PRESTASI_SISWA,
            'POIN_PRESTASI_SISWA' => $item->POIN_PRESTASI_SISWA,
            'kategori_prestasi' => $kategoriPrestasi ? [
                'ID_KATEGORI_PRESTASI' => $kategoriPrestasi->ID_REF_KAT_PRESTASI,
                'JENIS_PRESTASI' => $kategoriPrestasi->NAMA_KAT_PRESTASI,
            ] : null,
            'tahun_ajaran' => $item->tahunAjaran ? [
                'KODE_TA' => $item->tahunAjaran->KODE_TA,
                'TA' => $item->tahunAjaran->TA,
                'SEMESTER' => $item->tahunAjaran->SEMESTER,
            ] : null,
            'siswa' => $siswa ? [
                'ID_SISWA_TETAP' => $siswa->ID_SISWA_TETAP,
                'NISN_SISWA' => $siswa->NISN_SISWA,
                'NAMA_SISWA_TETAP' => $siswa->NAMA_SISWA_TETAP,
            ] : null,
            'kelas' => $kelas ? [
                'ID_KELAS' => $kelas->ID_KELAS,
                'KODE_KELAS' => $kelas->KODE_KELAS,
            ] : null,
            'tingkat' => $tingkat ? [
                'ID_TINGKAT' => $tingkat->ID_TINGKAT,
                'NAMA_TINGKATAN' => $tingkat->NAMA_TINGKATAN,
            ] : null,
        ];
    }

    private function formatPrestasiHistoryCollection(Collection $items): array
    {
        return $items
            ->map(fn (PrestasiPelanggaranSiswa $item) => $this->formatPrestasiSiswa($item))
            ->values()
            ->all();
    }

    private function formatSiswaLookup(Siswa $siswa): array
    {
        $latestSiswaKelas = $siswa->siswaKelas->sortByDesc('ID_SISWA_KELAS')->first();
        $kelas = $latestSiswaKelas?->kelas;
        $tingkat = $kelas?->tingkat;

        return [
            'ID_SISWA_TETAP' => $siswa->ID_SISWA_TETAP,
            'NISN_SISWA' => $siswa->NISN_SISWA,
            'NAMA_SISWA_TETAP' => $siswa->NAMA_SISWA_TETAP,
            'JURUSAN' => $siswa->programKeahlian?->NAMA_PROG_KEAHLIAN,
            'KODE_TA' => $latestSiswaKelas?->KODE_TA ?? $siswa->KODE_TA,
            'kelas' => $kelas ? [
                'ID_KELAS' => $kelas->ID_KELAS,
                'KODE_KELAS' => $kelas->KODE_KELAS,
            ] : null,
            'tingkat' => $tingkat ? [
                'ID_TINGKAT' => $tingkat->ID_TINGKAT,
                'NAMA_TINGKATAN' => $tingkat->NAMA_TINGKATAN,
            ] : null,
        ];
    }
}
