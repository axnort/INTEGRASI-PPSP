<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kesiswaan\StorePelanggaranSiswaRequest;
use App\Models\KategoriPelanggaran;
use App\Models\Kelas;
use App\Models\PrestasiPelanggaranSiswa;
use App\Models\ReferensiPelanggaran;
use App\Models\Siswa;
use App\Models\TahunAjaran;
use App\Responses\ApiResponse;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class GuruBkPelanggaranSiswaController extends Controller
{
    private const PELANGGARAN_KETERLAMBATAN_REKOMENDASI_PULANG = [
        'Terlambat masuk jam pertama kurang dari sepuluh menit',
        'Terlambat masuk jam pertama lebih dari sepuluh menit setelah bel berbunyi',
    ];

    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $kategoriPelanggaranId = $request->integer('kategori_pelanggaran_id');
        $onlySp = $request->boolean('only_sp');
        $perPage = $request->integer('per_page', 10);
        $allowedPerPageOptions = [10, 25, 50, 100];

        if (!in_array($perPage, $allowedPerPageOptions, true)) {
            $perPage = 10;
        }

        $query = $this->pelanggaranQuery($search, $kategoriPelanggaranId);
        $studentQuery = $this->siswaPelanggaranQuery($search, $kategoriPelanggaranId, $onlySp);

        $ringkasan = [
            'total_data' => (clone $query)->count(),
            'total_poin_pelanggaran' => (int) (clone $query)->sum('POIN_PELANGGARAN'),
            'total_siswa' => (clone $studentQuery)->count(),
        ];

        $data = $studentQuery
            ->orderByDesc('latest_pelanggaran_id')
            ->orderBy('NAMA_SISWA_TETAP')
            ->paginate($perPage);

        return ApiResponse::success([
            'data' => collect($data->items())
                ->map(fn (Siswa $item) => $this->formatSiswaPelanggaranSummary($item))
                ->values(),
            'meta' => [
                'page' => $data->currentPage(),
                'pages' => $data->lastPage(),
                'per_page' => $data->perPage(),
                'total' => $data->total(),
            ],
            'ringkasan' => $ringkasan,
            'filters' => [
                'kategori_pelanggaran' => KategoriPelanggaran::query()
                    ->orderBy('NAMA_KAT_PELANGGARAN')
                    ->get(['ID_REF_KAT_PELANGGARAN as ID_KATEGORI_PELANGGARAN', 'NAMA_KAT_PELANGGARAN as JENIS_PELANGGARAN']),
            ],
        ], 'Data pelanggaran siswa berhasil dimuat');
    }

    public function rekomendasiPulang(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $perPage = $request->integer('per_page', 10);
        $allowedPerPageOptions = [10, 25, 50, 100];
        $tahunAjaranAktif = $this->currentTahunAjaran();

        if (! $tahunAjaranAktif) {
            return ApiResponse::error('Tahun ajaran aktif tidak ditemukan', 422);
        }

        if (!in_array($perPage, $allowedPerPageOptions, true)) {
            $perPage = 10;
        }

        $query = Siswa::query()
            ->with(['siswaKelas.kelas.tingkat', 'programKeahlian'])
            ->where(function ($query) {
                $this->applySiswaAktifConstraint($query);
            })
            ->withCount([
                'prestasiPelanggaranSiswas as total_keterlambatan_rekomendasi_pulang' => function ($query) use ($tahunAjaranAktif) {
                    $this->applyRekomendasiPulangRecordConstraint($query, $tahunAjaranAktif->KODE_TA);
                },
            ])
            ->whereHas('prestasiPelanggaranSiswas', function ($query) use ($tahunAjaranAktif) {
                $this->applyRekomendasiPulangRecordConstraint($query, $tahunAjaranAktif->KODE_TA);
            })
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($subQuery) use ($search) {
                    $subQuery->where('NAMA_SISWA_TETAP', 'like', '%' . $search . '%')
                        ->orWhere('NISN_SISWA', 'like', '%' . $search . '%');
                });
            })
            ->having('total_keterlambatan_rekomendasi_pulang', '>=', 3)
            ->orderByDesc('total_keterlambatan_rekomendasi_pulang')
            ->orderBy('NAMA_SISWA_TETAP');

        $data = $query->paginate($perPage);

        return ApiResponse::success([
            'data' => collect($data->items())
                ->map(fn (Siswa $item) => $this->formatRekomendasiPulang($item))
                ->values(),
            'meta' => [
                'page' => $data->currentPage(),
                'pages' => $data->lastPage(),
                'per_page' => $data->perPage(),
                'total' => $data->total(),
            ],
        ], 'Data rekomendasi pulang berhasil dimuat');
    }

    public function notifikasiRekomendasiPulang(): JsonResponse
    {
        $tahunAjaranAktif = $this->currentTahunAjaran();

        if (! $tahunAjaranAktif) {
            return ApiResponse::error('Tahun ajaran aktif tidak ditemukan', 422);
        }

        $countQuery = Siswa::query()
            ->select('ID_SISWA_TETAP')
            ->where(function ($query) {
                $this->applySiswaAktifConstraint($query);
            })
            ->withCount([
                'prestasiPelanggaranSiswas as total_keterlambatan_rekomendasi_pulang' => function ($query) use ($tahunAjaranAktif) {
                    $this->applyRekomendasiPulangRecordConstraint($query, $tahunAjaranAktif->KODE_TA);
                },
            ])
            ->whereHas('prestasiPelanggaranSiswas', function ($query) use ($tahunAjaranAktif) {
                $this->applyRekomendasiPulangRecordConstraint($query, $tahunAjaranAktif->KODE_TA);
            })
            ->having('total_keterlambatan_rekomendasi_pulang', '>=', 3);

        $query = Siswa::query()
            ->select('ID_SISWA_TETAP', 'NAMA_SISWA_TETAP', 'NISN_SISWA')
            ->where(function ($query) {
                $this->applySiswaAktifConstraint($query);
            })
            ->with([
                'siswaKelas' => function ($query) {
                    $query->select('ID_SISWA_KELAS', 'ID_SISWA_TETAP', 'ID_KELAS')
                        ->orderByDesc('ID_SISWA_KELAS');
                },
                'siswaKelas.kelas' => function ($query) {
                    $query->select('ID_KELAS', 'KODE_KELAS');
                },
            ])
            ->withCount([
                'prestasiPelanggaranSiswas as total_keterlambatan_rekomendasi_pulang' => function ($query) use ($tahunAjaranAktif) {
                    $this->applyRekomendasiPulangRecordConstraint($query, $tahunAjaranAktif->KODE_TA);
                },
            ])
            ->withMax([
                'prestasiPelanggaranSiswas as latest_pelanggaran_id' => function ($query) use ($tahunAjaranAktif) {
                    $this->applyRekomendasiPulangRecordConstraint($query, $tahunAjaranAktif->KODE_TA);
                },
            ], 'ID_PRESTASI_PELANGGARAN_SISWA')
            ->whereHas('prestasiPelanggaranSiswas', function ($query) use ($tahunAjaranAktif) {
                $this->applyRekomendasiPulangRecordConstraint($query, $tahunAjaranAktif->KODE_TA);
            })
            ->having('total_keterlambatan_rekomendasi_pulang', '>=', 3)
            ->orderByDesc('total_keterlambatan_rekomendasi_pulang')
            ->orderBy('NAMA_SISWA_TETAP');

        $count = DB::query()
            ->fromSub($countQuery, 'rekomendasi_pulang')
            ->count();

        $items = $query
            ->limit(10)
            ->get()
            ->map(function (Siswa $siswa) {
                $latestSiswaKelas = $siswa->siswaKelas->first();

                return [
                    'id' => $siswa->ID_SISWA_TETAP,
                    'nama_siswa' => $siswa->NAMA_SISWA_TETAP,
                    'nisn' => $siswa->NISN_SISWA,
                    'kode_kelas' => $latestSiswaKelas?->kelas?->KODE_KELAS,
                    'total_keterlambatan' => (int) ($siswa->total_keterlambatan_rekomendasi_pulang ?? 0),
                    'latest_pelanggaran_id' => (int) ($siswa->latest_pelanggaran_id ?? 0),
                ];
            });

        return ApiResponse::success([
            'count' => $count,
            'data' => $items,
        ], 'Notifikasi rekomendasi pulang berhasil dimuat.');
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $kategoriPelanggaranId = $request->integer('kategori_pelanggaran_id');

        $siswa = $this->siswaPelanggaranQuery(kategoriPelanggaranId: $kategoriPelanggaranId)
            ->where('ID_SISWA_TETAP', $id)
            ->firstOrFail();

        $riwayatQuery = $siswa->prestasiPelanggaranSiswas()
            ->with(['tahunAjaran', 'referensiPelanggaran.kategoriPelanggaran'])
            ->where(function ($builder) use ($kategoriPelanggaranId) {
                $this->applyPelanggaranRecordConstraint($builder, $kategoriPelanggaranId);
            })
            ->orderByDesc('ID_PRESTASI_PELANGGARAN_SISWA');

        return ApiResponse::success([
            'data' => [
                ...$this->formatSiswaPelanggaranSummary($siswa),
                'riwayat_pelanggaran' => $this->formatPelanggaranHistoryCollection($riwayatQuery->get()),
            ],
        ], 'Detail pelanggaran siswa berhasil dimuat');
    }

    public function store(StorePelanggaranSiswaRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $siswa = Siswa::query()
            ->with(['siswaKelas.kelas.tingkat', 'programKeahlian'])
            ->where('ID_SISWA_TETAP', $validated['ID_SISWA_TERCATAT'])
            ->where(function ($query) {
                $this->applySiswaAktifConstraint($query);
            })
            ->firstOrFail();

        $referensiPelanggaran = ReferensiPelanggaran::query()
            ->with('kategoriPelanggaran')
            ->where('ID_REF_PELANGGARAN', $validated['ID_REF_PELANGGARAN'])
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
                'NAMA_PRESTASI_SISWA' => null,
                'POIN_PRESTASI_SISWA' => null,
                'NAMA_PELANGGARAN_SISWA' => $referensiPelanggaran->NAMA_PELANGGARAN,
                'POIN_PELANGGARAN' => $referensiPelanggaran->POIN_PELANGGARAN,
            ]);
        } catch (QueryException) {
            return ApiResponse::error('Poin pelanggaran siswa gagal dicatat', 500);
        }

        $item->load([
            'tahunAjaran',
            'siswa.siswaKelas.kelas.tingkat',
            'referensiPelanggaran.kategoriPelanggaran',
        ]);

        return ApiResponse::success(
            $this->formatPelanggaranSiswa($item),
            'Poin pelanggaran siswa berhasil dicatat',
            201
        );
    }

    public function destroy(int $id): JsonResponse
    {
        $item = $this->basePelanggaranQuery()
            ->where('ID_PRESTASI_PELANGGARAN_SISWA', $id)
            ->firstOrFail();

        try {
            $item->delete();
        } catch (QueryException) {
            return ApiResponse::error('Poin pelanggaran siswa gagal dihapus', 500);
        }

        return ApiResponse::success(null, 'Poin pelanggaran siswa berhasil dihapus');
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
            ->where(function ($query) {
                $this->applySiswaAktifConstraint($query);
            })
            ->first();

        return ApiResponse::success([
            'data' => $siswa ? [$this->formatSiswaLookup($siswa)] : [],
        ], 'Data siswa berhasil dimuat');
    }

    public function rekapPoin(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $kodeTa = trim((string) $request->query('kode_ta', ''));
        $kategoriPelanggaranId = $request->integer('kategori_pelanggaran_id');
        $kelasId = $request->integer('kelas_id');
        $siswaId = $request->integer('siswa_id');
        $perPage = $request->integer('per_page', 10);
        $allowedPerPageOptions = [10, 25, 50, 100];

        if (!in_array($perPage, $allowedPerPageOptions, true)) {
            $perPage = 10;
        }

        $query = $this->siswaRekapPoinQuery($search, $kodeTa, $kategoriPelanggaranId, $kelasId, $siswaId);
        $allRows = (clone $query)->get()
            ->map(fn (Siswa $siswa) => $this->formatSiswaRekapPoin($siswa, $kodeTa));

        $data = $query
            ->orderBy('NAMA_SISWA_TETAP')
            ->paginate($perPage);

        return ApiResponse::success([
            'data' => collect($data->items())
                ->map(fn (Siswa $item) => $this->formatSiswaRekapPoin($item, $kodeTa))
                ->values(),
            'meta' => [
                'page' => $data->currentPage(),
                'pages' => $data->lastPage(),
                'per_page' => $data->perPage(),
                'total' => $data->total(),
            ],
            'ringkasan' => [
                'total_siswa' => $allRows->count(),
                'total_data_prestasi' => (int) $allRows->sum('total_data_prestasi'),
                'total_data_pelanggaran' => (int) $allRows->sum('total_data_pelanggaran'),
                'total_poin_prestasi' => (int) $allRows->sum('total_poin_prestasi'),
                'total_poin_pelanggaran' => (int) $allRows->sum('total_poin_pelanggaran'),
                'total_poin_akhir' => (int) $allRows->sum('total_poin_akhir'),
            ],
            'filters' => [
                'tahun_ajaran' => TahunAjaran::query()
                    ->orderByDesc('IS_CURRENT')
                    ->orderByDesc('KODE_TA')
                    ->get(['KODE_TA', 'TA', 'SEMESTER', 'IS_CURRENT']),
                'kelas' => Kelas::query()
                    ->where(function ($query) {
                        $query->whereNull('IS_DELETE')
                            ->orWhere('IS_DELETE', 0);
                    })
                    ->orderBy('KODE_KELAS')
                    ->get(['ID_KELAS', 'KODE_KELAS']),
                'kategori_pelanggaran' => KategoriPelanggaran::query()
                    ->orderBy('NAMA_KAT_PELANGGARAN')
                    ->get(['ID_REF_KAT_PELANGGARAN as ID_KATEGORI_PELANGGARAN', 'NAMA_KAT_PELANGGARAN as JENIS_PELANGGARAN']),
            ],
        ], 'Data laporan poin siswa berhasil dimuat');
    }

    public function exportRekapPoinPdf(Request $request): Response|JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $kodeTa = trim((string) $request->query('kode_ta', ''));
        $kategoriPelanggaranId = $request->integer('kategori_pelanggaran_id');
        $kelasId = $request->integer('kelas_id');
        $siswaId = $request->integer('siswa_id');

        $rows = $this->siswaRekapPoinQuery($search, $kodeTa, $kategoriPelanggaranId, $kelasId, $siswaId)
            ->orderBy('NAMA_SISWA_TETAP')
            ->get()
            ->sortBy([
                fn (Siswa $siswa) => $this->latestKelasLabel($siswa, $kodeTa),
                fn (Siswa $siswa) => $siswa->NAMA_SISWA_TETAP ?? '',
            ])
            ->values()
            ->map(fn (Siswa $siswa) => $this->formatSiswaRekapPoin($siswa, $kodeTa));

        if ($rows->isEmpty()) {
            return ApiResponse::error('Belum ada data rekap poin siswa yang dapat diekspor', 422);
        }

        $kategoriLabel = 'Semua Jenis Pelanggaran';

        if ($kategoriPelanggaranId) {
            $kategoriLabel = KategoriPelanggaran::query()
                ->where('ID_REF_KAT_PELANGGARAN', $kategoriPelanggaranId)
                ->value('NAMA_KAT_PELANGGARAN') ?? 'Jenis pelanggaran tidak ditemukan';
        }

        $kelasLabel = 'Semua Kelas';
        $tahunAjaranLabel = 'Semua Tahun Angkatan';

        if ($kodeTa !== '' && $kodeTa !== 'all') {
            $tahunAjaran = TahunAjaran::query()
                ->where('KODE_TA', $kodeTa)
                ->first();
            $tahunAjaranLabel = $tahunAjaran
                ? $this->formatTahunAjaranLabel($tahunAjaran)
                : $kodeTa;
        }

        if ($kelasId) {
            $kelasLabel = Kelas::query()
                ->where('ID_KELAS', $kelasId)
                ->value('KODE_KELAS') ?? 'Kelas tidak ditemukan';
        }

        $ringkasan = [
            'total_siswa' => $rows->count(),
            'total_data_prestasi' => (int) $rows->sum('total_data_prestasi'),
            'total_data_pelanggaran' => (int) $rows->sum('total_data_pelanggaran'),
            'total_poin_prestasi' => (int) $rows->sum('total_poin_prestasi'),
            'total_poin_pelanggaran' => (int) $rows->sum('total_poin_pelanggaran'),
        ];
        $ringkasan['total_poin_akhir'] = $ringkasan['total_poin_prestasi'] - $ringkasan['total_poin_pelanggaran'];

        $pdf = Pdf::loadView('exports.guru-bk-rekap-poin-siswa', [
            'rows' => $rows,
            'groupedRows' => $rows->groupBy(fn (array $row) => $row['kelas']['KODE_KELAS'] ?? 'Tanpa Kelas'),
            'filters' => [
                'search' => $search !== '' ? $search : '-',
                'tahun_angkatan' => $tahunAjaranLabel,
                'kelas' => $kelasLabel,
                'kategori_pelanggaran' => $kategoriLabel,
            ],
            'ringkasan' => $ringkasan,
            'generatedAt' => now(),
            'school' => $this->schoolProfile(),
            ...$this->warningLetterImages(),
        ])->setPaper('a4', 'landscape');

        return $pdf->download('Rekap Poin Siswa.pdf');
    }

    public function exportSuratPeringatanPdf(Request $request, int $id): Response
    {
        $validated = $request->validate([
            'nomor_surat' => ['required', 'string', 'max:100'],
        ], [
            'nomor_surat.required' => 'Nomor surat wajib diisi',
        ]);

        $siswa = $this->siswaPelanggaranQuery()
            ->where('ID_SISWA_TETAP', $id)
            ->firstOrFail();

        $data = $this->formatSiswaPelanggaranSummary($siswa);
        $rekomendasiSurat = $data['rekomendasi_surat'];

        if (!$rekomendasiSurat) {
            return response([
                'message' => 'Siswa belum memenuhi ambang batas surat peringatan',
            ], 422);
        }

        $level = $rekomendasiSurat['TINGKAT_SURAT'];
        $pdf = Pdf::loadView('exports.guru-bk-surat-peringatan-siswa', [
            'siswa' => $data,
            'nomorSurat' => $validated['nomor_surat'],
            'level' => $level,
            'nextLevel' => $this->resolveNextSuratLevel($level),
            'tanggalSurat' => now()->locale('id')->translatedFormat('d F Y'),
            'school' => $this->schoolProfile(),
            ...$this->warningLetterImages(),
        ])->setPaper('a4', 'portrait');

        $filename = Str::slug($data['NAMA_SISWA_TETAP'] ?: 'siswa')
            . '-surat-peringatan-' . strtolower($level) . '.pdf';

        return $pdf->download($filename);
    }

    private function pelanggaranQuery(string $search = '', ?int $kategoriPelanggaranId = null): Builder
    {
        return $this->basePelanggaranQuery()
            ->when($search !== '', function ($query) use ($search) {
                $query->whereHas('siswa', function ($siswaQuery) use ($search) {
                    $siswaQuery->where('NAMA_SISWA_TETAP', 'like', '%' . $search . '%')
                        ->orWhere('NISN_SISWA', 'like', '%' . $search . '%');
                });
            })
            ->when($kategoriPelanggaranId, function ($query) use ($kategoriPelanggaranId) {
                $query->whereHas('referensiPelanggaran.kategoriPelanggaran', function ($kategoriQuery) use ($kategoriPelanggaranId) {
                    $kategoriQuery->where('ID_REF_KAT_PELANGGARAN', $kategoriPelanggaranId);
                });
            });
    }

    private function siswaPelanggaranQuery(string $search = '', ?int $kategoriPelanggaranId = null, bool $onlySp = false): Builder
    {
        $constraint = function ($query) use ($kategoriPelanggaranId) {
            $query->where(function ($builder) use ($kategoriPelanggaranId) {
                $this->applyPelanggaranRecordConstraint($builder, $kategoriPelanggaranId);
            });
        };
        $spConstraint = function ($query) {
            $query->where(function ($builder) {
                $this->applyPelanggaranRecordConstraint($builder);
            });
        };

        return Siswa::query()
            ->where(function ($query) {
                $this->applySiswaAktifConstraint($query);
            })
            ->with([
                'siswaKelas.kelas.tingkat',
                'programKeahlian',
                'prestasiPelanggaranSiswas' => function ($query) use ($constraint) {
                    $constraint($query);
                    $query->with(['tahunAjaran', 'referensiPelanggaran.kategoriPelanggaran'])
                        ->orderByDesc('ID_PRESTASI_PELANGGARAN_SISWA');
                },
            ])
            ->withCount(['prestasiPelanggaranSiswas as total_data_pelanggaran' => $constraint])
            ->withSum([
                'prestasiPelanggaranSiswas as total_poin_prestasi' => function ($query) {
                    $this->applyPrestasiRecordConstraint($query);
                },
            ], 'POIN_PRESTASI_SISWA')
            ->withSum(['prestasiPelanggaranSiswas as total_poin_pelanggaran' => $constraint], 'POIN_PELANGGARAN')
            ->withSum(['prestasiPelanggaranSiswas as total_poin_pelanggaran_sp' => $spConstraint], 'POIN_PELANGGARAN')
            ->withMax(['prestasiPelanggaranSiswas as latest_pelanggaran_id' => $constraint], 'ID_PRESTASI_PELANGGARAN_SISWA')
            ->whereHas('prestasiPelanggaranSiswas', $constraint)
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($subQuery) use ($search) {
                    $subQuery->where('NAMA_SISWA_TETAP', 'like', '%' . $search . '%')
                        ->orWhere('NISN_SISWA', 'like', '%' . $search . '%');
                });
            })
            ->when($onlySp, function ($query) {
                $query->havingRaw('(COALESCE(total_poin_pelanggaran_sp, 0) - COALESCE(total_poin_prestasi, 0)) >= 31');
            });
    }

    private function basePelanggaranQuery(): Builder
    {
        return PrestasiPelanggaranSiswa::query()
            ->with([
                'tahunAjaran',
                'referensiPelanggaran.kategoriPelanggaran',
                'siswa.siswaKelas.kelas.tingkat',
            ])
            ->whereNotNull('NAMA_PELANGGARAN_SISWA')
            ->where('NAMA_PELANGGARAN_SISWA', '!=', '');
    }

    private function siswaRekapPoinQuery(
        string $search = '',
        string $kodeTa = '',
        ?int $kategoriPelanggaranId = null,
        ?int $kelasId = null,
        ?int $siswaId = null
    ): Builder {
        $hasKodeTaFilter = $kodeTa !== '' && $kodeTa !== 'all';

        return Siswa::query()
            ->where(function ($query) {
                $this->applySiswaAktifConstraint($query);
            })
            ->with([
                'tahunAjaran',
                'siswaKelas' => function ($query) use ($hasKodeTaFilter, $kodeTa) {
                    $query
                        ->when($hasKodeTaFilter, fn ($builder) => $builder->where('KODE_TA', $kodeTa))
                        ->orderByDesc('KODE_TA')
                        ->orderByDesc('ID_SISWA_KELAS');
                },
                'siswaKelas.kelas.tingkat',
                'siswaKelas.tahunAjaran',
                'programKeahlian',
            ])
            ->withCount([
                'prestasiPelanggaranSiswas as total_data_prestasi' => function ($query) use ($hasKodeTaFilter, $kodeTa) {
                    $query->when($hasKodeTaFilter, fn ($builder) => $builder->where('KODE_TA', $kodeTa));
                    $this->applyPrestasiRecordConstraint($query);
                },
                'prestasiPelanggaranSiswas as total_data_pelanggaran' => function ($query) use ($kategoriPelanggaranId, $hasKodeTaFilter, $kodeTa) {
                    $query->when($hasKodeTaFilter, fn ($builder) => $builder->where('KODE_TA', $kodeTa));
                    $query->where(function ($builder) use ($kategoriPelanggaranId) {
                        $this->applyPelanggaranRecordConstraint($builder, $kategoriPelanggaranId);
                    });
                },
            ])
            ->withSum([
                'prestasiPelanggaranSiswas as total_poin_prestasi' => function ($query) use ($hasKodeTaFilter, $kodeTa) {
                    $query->when($hasKodeTaFilter, fn ($builder) => $builder->where('KODE_TA', $kodeTa));
                    $this->applyPrestasiRecordConstraint($query);
                },
            ], 'POIN_PRESTASI_SISWA')
            ->withSum([
                'prestasiPelanggaranSiswas as total_poin_pelanggaran' => function ($query) use ($kategoriPelanggaranId, $hasKodeTaFilter, $kodeTa) {
                    $query->when($hasKodeTaFilter, fn ($builder) => $builder->where('KODE_TA', $kodeTa));
                    $query->where(function ($builder) use ($kategoriPelanggaranId) {
                        $this->applyPelanggaranRecordConstraint($builder, $kategoriPelanggaranId);
                    });
                },
            ], 'POIN_PELANGGARAN')
            ->where(function ($query) use ($kategoriPelanggaranId, $hasKodeTaFilter, $kodeTa) {
                if ($kategoriPelanggaranId) {
                    $query->whereHas('prestasiPelanggaranSiswas', function ($pelanggaranQuery) use ($kategoriPelanggaranId, $hasKodeTaFilter, $kodeTa) {
                        $pelanggaranQuery->when($hasKodeTaFilter, fn ($builder) => $builder->where('KODE_TA', $kodeTa));
                        $pelanggaranQuery->where(function ($builder) use ($kategoriPelanggaranId) {
                            $this->applyPelanggaranRecordConstraint($builder, $kategoriPelanggaranId);
                        });
                    });

                    return;
                }

                $query->whereHas('prestasiPelanggaranSiswas', function ($prestasiQuery) use ($hasKodeTaFilter, $kodeTa) {
                    $prestasiQuery->when($hasKodeTaFilter, fn ($builder) => $builder->where('KODE_TA', $kodeTa));
                    $this->applyPrestasiRecordConstraint($prestasiQuery);
                })
                    ->orWhereHas('prestasiPelanggaranSiswas', function ($pelanggaranQuery) use ($hasKodeTaFilter, $kodeTa) {
                        $pelanggaranQuery->when($hasKodeTaFilter, fn ($builder) => $builder->where('KODE_TA', $kodeTa));
                        $pelanggaranQuery->where(function ($builder) {
                            $this->applyPelanggaranRecordConstraint($builder);
                        });
                    });
            })
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($subQuery) use ($search) {
                    $subQuery->where('NAMA_SISWA_TETAP', 'like', '%' . $search . '%')
                        ->orWhere('NISN_SISWA', 'like', '%' . $search . '%');
                });
            })
            ->when($hasKodeTaFilter, function ($query) use ($kodeTa) {
                $query->whereHas('siswaKelas', function ($kelasQuery) use ($kodeTa) {
                    $kelasQuery->where('KODE_TA', $kodeTa);
                });
            })
            ->when($kelasId, function ($query) use ($kelasId, $hasKodeTaFilter, $kodeTa) {
                $query->whereHas('siswaKelas', function ($kelasQuery) use ($kelasId, $hasKodeTaFilter, $kodeTa) {
                    $kelasQuery
                        ->where('ID_KELAS', $kelasId)
                        ->when($hasKodeTaFilter, fn ($builder) => $builder->where('KODE_TA', $kodeTa));
                });
            })
            ->when($siswaId, function ($query) use ($siswaId) {
                $query->where('ID_SISWA_TETAP', $siswaId);
            });
    }

    private function formatSiswaPelanggaranSummary(Siswa $siswa): array
    {
        $latestSiswaKelas = $siswa->siswaKelas->sortByDesc('ID_SISWA_KELAS')->first();
        $kelas = $latestSiswaKelas?->kelas;
        $tingkat = $kelas?->tingkat;
        $totalPoinPrestasi = (int) ($siswa->total_poin_prestasi ?? 0);
        $totalPoinPelanggaran = (int) ($siswa->total_poin_pelanggaran ?? 0);
        $totalPoinPelanggaranSp = (int) ($siswa->total_poin_pelanggaran_sp ?? $totalPoinPelanggaran);
        $sisaPoinPelanggaran = max($totalPoinPelanggaranSp - $totalPoinPrestasi, 0);

        return [
            'ID_SISWA_TETAP' => $siswa->ID_SISWA_TETAP,
            'KODE_TA' => $siswa->KODE_TA,
            'NAMA_SISWA_TETAP' => $siswa->NAMA_SISWA_TETAP,
            'NISN_SISWA' => $siswa->NISN_SISWA,
            'JURUSAN' => $siswa->programKeahlian?->NAMA_PROG_KEAHLIAN,
            'total_data_pelanggaran' => (int) ($siswa->total_data_pelanggaran ?? 0),
            'total_poin_pelanggaran' => $totalPoinPelanggaran,
            'total_poin_prestasi' => $totalPoinPrestasi,
            'total_poin_pelanggaran_sp' => $totalPoinPelanggaranSp,
            'sisa_poin_pelanggaran' => $sisaPoinPelanggaran,
            'rekomendasi_surat' => $this->resolveRekomendasiSurat($sisaPoinPelanggaran),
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

    private function formatPelanggaranSiswa(PrestasiPelanggaranSiswa $item): array
    {
        $siswa = $item->siswa;
        $latestSiswaKelas = $siswa?->siswaKelas?->sortByDesc('ID_SISWA_KELAS')->first();
        $kelas = $latestSiswaKelas?->kelas;
        $tingkat = $kelas?->tingkat;
        $kategoriPelanggaran = $item->referensiPelanggaran?->kategoriPelanggaran;

        return [
            'ID_PRESTASI_PELANGGARAN_SISWA' => $item->ID_PRESTASI_PELANGGARAN_SISWA,
            'KODE_TA' => $item->KODE_TA,
            'NAMA_PELANGGARAN_SISWA' => $item->NAMA_PELANGGARAN_SISWA,
            'POIN_PELANGGARAN' => $item->POIN_PELANGGARAN,
            'kategori_pelanggaran' => $kategoriPelanggaran ? [
                'ID_KATEGORI_PELANGGARAN' => $kategoriPelanggaran->ID_REF_KAT_PELANGGARAN,
                'JENIS_PELANGGARAN' => $kategoriPelanggaran->NAMA_KAT_PELANGGARAN,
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

    private function formatPelanggaranHistoryCollection(Collection $items): array
    {
        return $items
            ->map(fn (PrestasiPelanggaranSiswa $item) => $this->formatPelanggaranSiswa($item))
            ->values()
            ->all();
    }

    private function formatSiswaRekapPoin(Siswa $siswa, string $kodeTa = ''): array
    {
        $latestSiswaKelas = $this->resolveSiswaKelasForRekap($siswa, $kodeTa);
        $kelas = $latestSiswaKelas?->kelas;
        $tingkat = $kelas?->tingkat;
        $tahunAjaran = $latestSiswaKelas?->tahunAjaran ?? $siswa->tahunAjaran;
        $totalPoinPrestasi = (int) ($siswa->total_poin_prestasi ?? 0);
        $totalPoinPelanggaran = (int) ($siswa->total_poin_pelanggaran ?? 0);
        $sisaPoinPelanggaran = max($totalPoinPelanggaran - $totalPoinPrestasi, 0);

        return [
            'ID_SISWA_TETAP' => $siswa->ID_SISWA_TETAP,
            'NAMA_SISWA_TETAP' => $siswa->NAMA_SISWA_TETAP,
            'NISN_SISWA' => $siswa->NISN_SISWA,
            'JURUSAN' => $siswa->programKeahlian?->NAMA_PROG_KEAHLIAN,
            'total_data_prestasi' => (int) ($siswa->total_data_prestasi ?? 0),
            'total_data_pelanggaran' => (int) ($siswa->total_data_pelanggaran ?? 0),
            'total_poin_prestasi' => $totalPoinPrestasi,
            'total_poin_pelanggaran' => $totalPoinPelanggaran,
            'total_poin_akhir' => $totalPoinPrestasi - $totalPoinPelanggaran,
            'sisa_poin_pelanggaran' => $sisaPoinPelanggaran,
            'rekomendasi_surat' => $this->resolveRekomendasiSurat($sisaPoinPelanggaran),
            'tahun_ajaran' => $tahunAjaran ? [
                'KODE_TA' => $tahunAjaran->KODE_TA,
                'TA' => $tahunAjaran->TA,
                'SEMESTER' => $tahunAjaran->SEMESTER,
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

    private function latestKelasLabel(Siswa $siswa, string $kodeTa = ''): string
    {
        return $this->resolveSiswaKelasForRekap($siswa, $kodeTa)?->kelas?->KODE_KELAS ?? 'Tanpa Kelas';
    }

    private function formatTahunAjaranLabel(TahunAjaran $tahunAjaran): string
    {
        $label = (string) ($tahunAjaran->TA ?? $tahunAjaran->KODE_TA);

        if (!empty($tahunAjaran->SEMESTER)) {
            $label .= ' - ' . $tahunAjaran->SEMESTER;
        }

        return $label;
    }

    private function resolveSiswaKelasForRekap(Siswa $siswa, string $kodeTa = '')
    {
        $siswaKelas = $siswa->siswaKelas;

        if ($kodeTa !== '' && $kodeTa !== 'all') {
            return $siswaKelas
                ->where('KODE_TA', (int) $kodeTa)
                ->sortByDesc('ID_SISWA_KELAS')
                ->first();
        }

        return $siswaKelas
            ->sortByDesc('KODE_TA')
            ->sortByDesc('ID_SISWA_KELAS')
            ->first();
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

    private function applyPelanggaranRecordConstraint(Builder $query, ?int $kategoriPelanggaranId = null): void
    {
        $query->whereNotNull('NAMA_PELANGGARAN_SISWA')
            ->where('NAMA_PELANGGARAN_SISWA', '!=', '');

        if ($kategoriPelanggaranId) {
            $query->whereHas('referensiPelanggaran.kategoriPelanggaran', function ($kategoriQuery) use ($kategoriPelanggaranId) {
                $kategoriQuery->where('ID_REF_KAT_PELANGGARAN', $kategoriPelanggaranId);
            });
        }
    }

    private function applyPrestasiRecordConstraint(Builder $query): void
    {
        $query->whereNotNull('NAMA_PRESTASI_SISWA')
            ->where('NAMA_PRESTASI_SISWA', '!=', '');
    }

    private function applyKeterlambatanRekomendasiPulangConstraint(Builder $query): void
    {
        $query->whereIn('NAMA_PELANGGARAN_SISWA', self::PELANGGARAN_KETERLAMBATAN_REKOMENDASI_PULANG);
    }

    private function applyRekomendasiPulangRecordConstraint(Builder $query, int $kodeTa): void
    {
        $query->where('KODE_TA', $kodeTa);
        $this->applyKeterlambatanRekomendasiPulangConstraint($query);
    }

    private function currentTahunAjaran(): ?TahunAjaran
    {
        return TahunAjaran::query()
            ->where('IS_CURRENT', 1)
            ->orderByDesc('KODE_TA')
            ->first();
    }

    private function applySiswaAktifConstraint(Builder $query): void
    {
        $query->where(function ($subQuery) {
            $subQuery->whereNull('TAHUN_LULUS')
                ->orWhere('TAHUN_LULUS', '');
        });
    }

    private function formatRekomendasiPulang(Siswa $siswa): array
    {
        $latestSiswaKelas = $siswa->siswaKelas->sortByDesc('ID_SISWA_KELAS')->first();
        $kelas = $latestSiswaKelas?->kelas;
        $tingkat = $kelas?->tingkat;

        return [
            'ID_SISWA_TETAP' => $siswa->ID_SISWA_TETAP,
            'NAMA_SISWA_TETAP' => $siswa->NAMA_SISWA_TETAP,
            'NISN_SISWA' => $siswa->NISN_SISWA,
            'JURUSAN' => $siswa->programKeahlian?->NAMA_PROG_KEAHLIAN,
            'total_keterlambatan' => (int) ($siswa->total_keterlambatan_rekomendasi_pulang ?? 0),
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

    private function resolveNextSuratLevel(string $level): string
    {
        return match ($level) {
            'I' => 'II',
            'II' => 'III',
            default => 'III',
        };
    }

    private function schoolProfile(): array
    {
        return [
            'foundation' => 'YAYASAN BOPKRI YOGYAKARTA',
            'name' => 'SEKOLAH MENENGAH KEJURUAN BOPKRI 2 YOGYAKARTA',
            'address' => 'Jalan Kapten Laut Samadikun 6 Wirogunan Mergangsan Yogyakarta 55151',
            'phone' => '(0274) 376563',
            'email' => 'bopkri2smk@gmail.com',
            'website' => 'smkbopkri2yogya.sch.id',
            'workUnit' => 'SMK BOPKRI 2 Yogyakarta',
            'npsn' => '20403168',
            'principalName' => 'Visa Veronica, M.Pd.',
            'principalTitle' => 'Kepala Sekolah',
            'principalNiy' => '015820570',
        ];
    }

    private function warningLetterImages(): array
    {
        return [
            'logo' => $this->imageDataUri(public_path('images/logo-smk-bopkri-2.png')),
            'signature' => $this->imageDataUri(public_path('images/TTD.png')),
            'phoneIcon' => $this->imageDataUri(public_path('images/telephone.png')),
            'mailIcon' => $this->imageDataUri(public_path('images/mail.png')),
            'webIcon' => $this->imageDataUri(public_path('images/web.png')),
        ];
    }

    private function imageDataUri(string $path): ?string
    {
        if (!is_file($path)) {
            return null;
        }

        $contents = @file_get_contents($path);

        if ($contents === false) {
            return null;
        }

        return 'data:image/png;base64,' . base64_encode($contents);
    }
}
