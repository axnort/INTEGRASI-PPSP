<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kesiswaan\StoreSuratPeringatanSiswaRequest;
use App\Http\Requests\Kesiswaan\UpdateSuratPeringatanSiswaRequest;
use App\Models\Kelas;
use App\Models\Siswa;
use App\Models\SuratPeringatanSiswa;
use App\Responses\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

class GuruBkSuratPeringatanSiswaController extends Controller
{
    private const STATUS_DRAFT = 'DRAFT';
    private const STATUS_BELUM_CETAK = 'BELUM CETAK';
    private const STATUS_BERHASIL_CETAK = 'BERHASIL CETAK';

    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $status = trim((string) $request->query('status', ''));
        $tingkatSurat = trim((string) $request->query('tingkat_surat', ''));
        $tanggalFilter = trim((string) $request->query('tanggal_filter', ''));
        $tanggalDari = trim((string) $request->query('tanggal_dari', ''));
        $tanggalSampai = trim((string) $request->query('tanggal_sampai', ''));
        $kodeKelas = trim((string) $request->query('kode_kelas', ''));
        $perPage = $request->integer('per_page', 10);
        $page = max($request->integer('page', 1), 1);
        $allowedPerPageOptions = [10, 25, 50, 100];

        if (!in_array($perPage, $allowedPerPageOptions, true)) {
            $perPage = 10;
        }

        $persistedItems = SuratPeringatanSiswa::query()
            ->with($this->suratPeringatanRelations())
            ->orderByDesc('ID_SURAT_PERINGATAN')
            ->get()
            ->map(fn (SuratPeringatanSiswa $item) => $this->formatSuratPeringatan($item))
            ->values();

        $virtualItems = $this->virtualSuratPeringatanItems();

        $items = $persistedItems
            ->concat($virtualItems)
            ->sort(function (array $leftItem, array $rightItem) {
                $leftPoinSp = (int) ($leftItem['poin_sp'] ?? 0);
                $rightPoinSp = (int) ($rightItem['poin_sp'] ?? 0);

                if ($leftPoinSp !== $rightPoinSp) {
                    return $rightPoinSp <=> $leftPoinSp;
                }

                $leftTanggal = (string) ($leftItem['TANGGAL_SURAT'] ?? '');
                $rightTanggal = (string) ($rightItem['TANGGAL_SURAT'] ?? '');

                if ($leftTanggal !== $rightTanggal) {
                    return strcmp($rightTanggal, $leftTanggal);
                }

                return strcmp(
                    (string) ($leftItem['siswa']['NAMA_SISWA_TETAP'] ?? ''),
                    (string) ($rightItem['siswa']['NAMA_SISWA_TETAP'] ?? '')
                );
            })
            ->values();

        $searchFilteredItems = $items
            ->filter(fn (array $item) => $this->matchesSearch($item, $search))
            ->values();

        $filteredItems = $searchFilteredItems
            ->when($status !== '', function (Collection $collection) use ($status) {
                $normalizedStatus = $this->normalizeStatus($status);

                return $collection->filter(
                    fn (array $item) => $item['STATUS_SURAT'] === $normalizedStatus
                );
            })
            ->when($tingkatSurat !== '', function (Collection $collection) use ($tingkatSurat) {
                return $collection->filter(
                    fn (array $item) => $item['TINGKAT_SURAT'] === $tingkatSurat
                );
            })
            ->when($tanggalFilter === '7_hari_terakhir', function (Collection $collection) {
                $tanggalAwal = Carbon::today()->subDays(6)->toDateString();
                $tanggalAkhir = Carbon::today()->toDateString();

                return $collection->filter(function (array $item) use ($tanggalAwal, $tanggalAkhir) {
                    $tanggalSurat = $item['TANGGAL_SURAT'] ?? null;

                    return $tanggalSurat !== null
                        && $tanggalSurat >= $tanggalAwal
                        && $tanggalSurat <= $tanggalAkhir;
                });
            })
            ->when($tanggalFilter === 'range_tanggal', function (Collection $collection) use ($tanggalDari, $tanggalSampai) {
                return $collection->filter(function (array $item) use ($tanggalDari, $tanggalSampai) {
                    $tanggalSurat = $item['TANGGAL_SURAT'] ?? null;

                    if ($tanggalSurat === null) {
                        return false;
                    }

                    if ($tanggalDari !== '' && $tanggalSurat < $tanggalDari) {
                        return false;
                    }

                    if ($tanggalSampai !== '' && $tanggalSurat > $tanggalSampai) {
                        return false;
                    }

                    return true;
                });
            })
            ->when($kodeKelas !== '', function (Collection $collection) use ($kodeKelas) {
                return $collection->filter(
                    fn (array $item) => ($item['kelas']['KODE_KELAS'] ?? '') === $kodeKelas
                );
            })
            ->values();

        $data = new LengthAwarePaginator(
            $filteredItems->forPage($page, $perPage)->values()->all(),
            $filteredItems->count(),
            $perPage,
            $page,
            [
                'path' => $request->url(),
                'query' => $request->query(),
            ]
        );

        return ApiResponse::success([
            'data' => $data->items(),
            'meta' => [
                'page' => $data->currentPage(),
                'pages' => $data->lastPage(),
                'per_page' => $data->perPage(),
                'total' => $data->total(),
            ],
            'filters' => $this->buildFilterOptions(),
        ], 'Data surat peringatan siswa berhasil dimuat');
    }

    public function store(StoreSuratPeringatanSiswaRequest $request): JsonResponse
    {
        try {
            $data = SuratPeringatanSiswa::create($request->validated());
            $data->load($this->suratPeringatanRelations());
        } catch (QueryException $exception) {
            return ApiResponse::error('Surat peringatan siswa gagal ditambahkan', 500);
        }

        return ApiResponse::success(
            $this->formatSuratPeringatan($data),
            'Surat peringatan siswa berhasil ditambahkan',
            201
        );
    }

    public function nextNomorSurat(): JsonResponse
    {
        try {
            $nomorSurat = SuratPeringatanSiswa::generateNextNomorSurat();
        } catch (\RuntimeException $exception) {
            return ApiResponse::error($exception->getMessage(), 422);
        }

        return ApiResponse::success([
            'data' => [
                'NOMOR_SURAT' => $nomorSurat,
            ],
        ], 'Nomor surat berhasil dimuat');
    }

    public function show(int $id): JsonResponse
    {
        if ($id < 0) {
            $virtualSurat = $this->virtualSuratPeringatanBySiswaId(abs($id));

            abort_if($virtualSurat === null, 404);

            return ApiResponse::success([
                'data' => $virtualSurat,
            ], 'Detail surat peringatan siswa berhasil dimuat');
        }

        $data = SuratPeringatanSiswa::query()
            ->with($this->suratPeringatanRelations())
            ->where('ID_SURAT_PERINGATAN', $id)
            ->firstOrFail();

        return ApiResponse::success([
            'data' => $this->formatSuratPeringatan($data),
        ], 'Detail surat peringatan siswa berhasil dimuat');
    }

    public function update(UpdateSuratPeringatanSiswaRequest $request, int $id): JsonResponse
    {
        $data = SuratPeringatanSiswa::where('ID_SURAT_PERINGATAN', $id)->firstOrFail();

        try {
            $data->update($request->validated());
            $data->load($this->suratPeringatanRelations());
        } catch (QueryException $exception) {
            return ApiResponse::error('Surat peringatan siswa gagal diupdate', 500);
        }

        return ApiResponse::success(
            $this->formatSuratPeringatan($data),
            'Surat peringatan siswa berhasil diupdate'
        );
    }

    public function destroy(int $id): JsonResponse
    {
        $data = SuratPeringatanSiswa::where('ID_SURAT_PERINGATAN', $id)->firstOrFail();

        try {
            $data->delete();
        } catch (QueryException $exception) {
            return ApiResponse::error('Surat peringatan siswa gagal dihapus', 500);
        }

        return ApiResponse::success(null, 'Surat peringatan siswa berhasil dihapus');
    }

    private function formatSuratPeringatan(SuratPeringatanSiswa $data): array
    {
        $siswa = $data->siswa;
        $latestSiswaKelas = $siswa?->siswaKelas?->sortByDesc('ID_SISWA_KELAS')->first();
        $kelas = $latestSiswaKelas?->kelas;
        $tingkat = $kelas?->tingkat;
        $totalPoinPrestasi = (int) ($siswa->total_poin_prestasi ?? 0);
        $totalPoinPelanggaran = (int) ($siswa->total_poin_pelanggaran ?? 0);
        $poinSp = $this->resolvePoinSp($totalPoinPelanggaran, $totalPoinPrestasi);

        return [
            'ID_SURAT_PERINGATAN' => $data->ID_SURAT_PERINGATAN,
            'KODE_TA' => $data->KODE_TA,
            'ID_SISWA_TETAP' => $data->ID_SISWA_TETAP,
            'NOMOR_SURAT' => $data->NOMOR_SURAT,
            'TINGKAT_SURAT' => $data->TINGKAT_SURAT,
            'STATUS_SURAT' => $this->normalizeStatus($data->STATUS_SURAT),
            'TANGGAL_SURAT' => $data->TGL_SURAT_TERBIT?->toDateString(),
            'total_data_pelanggaran' => (int) ($siswa->total_data_pelanggaran ?? 0),
            'total_poin_prestasi' => $totalPoinPrestasi,
            'total_poin_pelanggaran' => $totalPoinPelanggaran,
            'poin_sp' => $poinSp,
            'sisa_poin_pelanggaran' => $poinSp,
            'is_virtual' => false,
            'tahun_ajaran' => $data->tahunAjaran ? [
                'KODE_TA' => $data->tahunAjaran->KODE_TA,
                'TA' => $data->tahunAjaran->TA,
                'SEMESTER' => $data->tahunAjaran->SEMESTER,
            ] : null,
            'siswa' => $siswa ? [
                'ID_SISWA_TETAP' => $siswa->ID_SISWA_TETAP,
                'NISN_SISWA' => $siswa->NISN_SISWA,
                'NAMA_SISWA_TETAP' => $siswa->NAMA_SISWA_TETAP,
                'JURUSAN' => $siswa->programKeahlian?->NAMA_PROG_KEAHLIAN,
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

    private function suratPeringatanRelations(): array
    {
        return [
            'tahunAjaran',
            'siswa' => function ($query) {
                $query->with([
                    'siswaKelas' => function ($siswaKelasQuery) {
                        $siswaKelasQuery
                            ->orderByDesc('KODE_TA')
                            ->orderByDesc('ID_SISWA_KELAS');
                    },
                    'siswaKelas.kelas.tingkat',
                    'programKeahlian',
                ])
                    ->withCount([
                        'prestasiPelanggaranSiswas as total_data_pelanggaran' => function ($prestasiPelanggaranQuery) {
                            $this->applyPelanggaranRecordConstraint($prestasiPelanggaranQuery);
                        },
                    ])
                    ->withSum([
                        'prestasiPelanggaranSiswas as total_poin_prestasi' => function ($prestasiPelanggaranQuery) {
                            $this->applyPrestasiRecordConstraint($prestasiPelanggaranQuery);
                        },
                    ], 'POIN_PRESTASI_SISWA')
                    ->withSum([
                        'prestasiPelanggaranSiswas as total_poin_pelanggaran' => function ($prestasiPelanggaranQuery) {
                            $this->applyPelanggaranRecordConstraint($prestasiPelanggaranQuery);
                        },
                    ], 'POIN_PELANGGARAN');
            },
        ];
    }

    private function applyPrestasiRecordConstraint($query): void
    {
        $query->whereNotNull('NAMA_PRESTASI_SISWA')
            ->where('NAMA_PRESTASI_SISWA', '!=', '');
    }

    private function applyPelanggaranRecordConstraint($query): void
    {
        $query->whereNotNull('NAMA_PELANGGARAN_SISWA')
            ->where('NAMA_PELANGGARAN_SISWA', '!=', '');
    }

    private function resolvePoinSp(int $totalPoinPelanggaran, int $totalPoinPrestasi): int
    {
        return max($totalPoinPelanggaran - $totalPoinPrestasi, 0);
    }

    private function normalizeStatus(?string $status): string
    {
        return match (strtoupper(trim((string) $status))) {
            'BERHASIL CETAK', 'TERBIT' => self::STATUS_BERHASIL_CETAK,
            'BELUM CETAK' => self::STATUS_BELUM_CETAK,
            default => self::STATUS_DRAFT,
        };
    }

    private function matchesSearch(array $item, string $search): bool
    {
        if ($search === '') {
            return true;
        }

        $haystacks = [
            $item['NOMOR_SURAT'] ?? '',
            $item['siswa']['NAMA_SISWA_TETAP'] ?? '',
            $item['siswa']['NISN_SISWA'] ?? '',
        ];

        $needle = mb_strtolower($search);

        foreach ($haystacks as $haystack) {
            if (mb_stripos((string) $haystack, $needle) !== false) {
                return true;
            }
        }

        return false;
    }

    private function buildFilterOptions(): array
    {
        $kelasOptions = Kelas::query()
            ->whereHas('siswaKelas')
            ->orderBy('KODE_KELAS')
            ->get(['KODE_KELAS'])
            ->pluck('KODE_KELAS')
            ->filter()
            ->unique()
            ->values()
            ->map(fn (string $kodeKelas) => [
                'value' => $kodeKelas,
                'label' => $kodeKelas,
            ])
            ->all();

        return [
            'tingkat_surat' => [
                ['value' => 'I', 'label' => 'SP I'],
                ['value' => 'II', 'label' => 'SP II'],
                ['value' => 'III', 'label' => 'SP III'],
            ],
            'status' => [
                ['value' => self::STATUS_DRAFT, 'label' => 'Draft'],
                ['value' => self::STATUS_BELUM_CETAK, 'label' => 'Belum Cetak'],
                ['value' => self::STATUS_BERHASIL_CETAK, 'label' => 'Berhasil Cetak'],
            ],
            'kelas' => $kelasOptions,
        ];
    }

    private function virtualSuratPeringatanItems(): Collection
    {
        return $this->suratPeringatanCandidateQuery()
            ->get()
            ->map(fn (Siswa $siswa) => $this->formatVirtualSuratPeringatan($siswa))
            ->filter()
            ->values();
    }

    private function virtualSuratPeringatanBySiswaId(int $siswaId): ?array
    {
        $siswa = $this->suratPeringatanCandidateQuery()
            ->where('ID_SISWA_TETAP', $siswaId)
            ->first();

        if (!$siswa) {
            return null;
        }

        return $this->formatVirtualSuratPeringatan($siswa);
    }

    private function suratPeringatanCandidateQuery(): Builder
    {
        return Siswa::query()
            ->where(function ($query) {
                $query->whereNull('TAHUN_LULUS')
                    ->orWhere('TAHUN_LULUS', '');
            })
            ->with([
                'tahunAjaran',
                'siswaKelas' => function ($query) {
                    $query
                        ->orderByDesc('KODE_TA')
                        ->orderByDesc('ID_SISWA_KELAS');
                },
                'siswaKelas.kelas.tingkat',
                'siswaKelas.tahunAjaran',
                'programKeahlian',
                'suratPeringatanSiswas',
            ])
            ->withCount([
                'prestasiPelanggaranSiswas as total_data_pelanggaran' => function ($query) {
                    $this->applyPelanggaranRecordConstraint($query);
                },
            ])
            ->withSum([
                'prestasiPelanggaranSiswas as total_poin_prestasi' => function ($query) {
                    $this->applyPrestasiRecordConstraint($query);
                },
            ], 'POIN_PRESTASI_SISWA')
            ->withSum([
                'prestasiPelanggaranSiswas as total_poin_pelanggaran' => function ($query) {
                    $this->applyPelanggaranRecordConstraint($query);
                },
            ], 'POIN_PELANGGARAN')
            ->whereHas('prestasiPelanggaranSiswas', function ($query) {
                $this->applyPelanggaranRecordConstraint($query);
            });
    }

    private function formatVirtualSuratPeringatan(Siswa $siswa): ?array
    {
        $latestSiswaKelas = $siswa->siswaKelas->sortByDesc('ID_SISWA_KELAS')->first();
        $kelas = $latestSiswaKelas?->kelas;
        $tingkat = $kelas?->tingkat;
        $tahunAjaran = $latestSiswaKelas?->tahunAjaran ?? $siswa->tahunAjaran;
        $totalPoinPrestasi = (int) ($siswa->total_poin_prestasi ?? 0);
        $totalPoinPelanggaran = (int) ($siswa->total_poin_pelanggaran ?? 0);
        $poinSp = $this->resolvePoinSp($totalPoinPelanggaran, $totalPoinPrestasi);
        $rekomendasiSurat = $this->resolveRekomendasiSurat($poinSp);

        if (!$rekomendasiSurat) {
            return null;
        }

        $tingkatSurat = $rekomendasiSurat['TINGKAT_SURAT'];
        $sudahAdaSuratDenganTingkatSama = $siswa->suratPeringatanSiswas
            ->contains(fn (SuratPeringatanSiswa $item) => strtoupper((string) $item->TINGKAT_SURAT) === $tingkatSurat);

        if ($sudahAdaSuratDenganTingkatSama) {
            return null;
        }

        return [
            'ID_SURAT_PERINGATAN' => -1 * (int) $siswa->ID_SISWA_TETAP,
            'KODE_TA' => $siswa->KODE_TA,
            'ID_SISWA_TETAP' => $siswa->ID_SISWA_TETAP,
            'NOMOR_SURAT' => null,
            'TINGKAT_SURAT' => $tingkatSurat,
            'STATUS_SURAT' => self::STATUS_DRAFT,
            'TANGGAL_SURAT' => null,
            'total_data_pelanggaran' => (int) ($siswa->total_data_pelanggaran ?? 0),
            'total_poin_prestasi' => $totalPoinPrestasi,
            'total_poin_pelanggaran' => $totalPoinPelanggaran,
            'poin_sp' => $poinSp,
            'sisa_poin_pelanggaran' => $poinSp,
            'is_virtual' => true,
            'tahun_ajaran' => $tahunAjaran ? [
                'KODE_TA' => $tahunAjaran->KODE_TA,
                'TA' => $tahunAjaran->TA,
                'SEMESTER' => $tahunAjaran->SEMESTER,
            ] : null,
            'siswa' => [
                'ID_SISWA_TETAP' => $siswa->ID_SISWA_TETAP,
                'NISN_SISWA' => $siswa->NISN_SISWA,
                'NAMA_SISWA_TETAP' => $siswa->NAMA_SISWA_TETAP,
                'JURUSAN' => $siswa->programKeahlian?->NAMA_PROG_KEAHLIAN,
            ],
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

    private function resolveRekomendasiSurat(int $totalPoin): ?array
    {
        if ($totalPoin >= 76) {
            return [
                'TINGKAT_SURAT' => 'III',
                'label' => 'SP III',
                'rentang_poin' => '76 - 100',
            ];
        }

        if ($totalPoin >= 51) {
            return [
                'TINGKAT_SURAT' => 'II',
                'label' => 'SP II',
                'rentang_poin' => '51 - 75',
            ];
        }

        if ($totalPoin >= 31) {
            return [
                'TINGKAT_SURAT' => 'I',
                'label' => 'SP I',
                'rentang_poin' => '31 - 50',
            ];
        }

        return null;
    }
}
