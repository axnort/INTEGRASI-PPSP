<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;
use App\Models\Kelas;
use App\Models\PrestasiPelanggaranSiswa;
use App\Models\Siswa;
use App\Models\TahunAjaran;
use App\Responses\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GuruBkDashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $highRiskLimit = max(1, min($request->integer('high_risk_limit', 5), 10));
        $leaderboardLimit = max(1, min($request->integer('leaderboard_limit', 5), 10));
        $perPage = max(5, min($request->integer('per_page', 10), 50));
        $semester = $request->query('semester');
        $jurusan = $request->query('jurusan');
        $kodeKelas = $request->query('kode_kelas');

        $totalSiswa = $this->applyKelasToSiswaQuery(
            $this->applyJurusanToSiswaQuery($this->activeSiswaQuery(), $jurusan),
            $kodeKelas,
            $semester,
        )->count();
        $prestasiQuery = $this->prestasiQuery();
        $pelanggaranQuery = $this->pelanggaranQuery();

       if ($semester) {
            $prestasiQuery->where('KODE_TA', $semester);
            $pelanggaranQuery->where('KODE_TA', $semester);
        }

        $this->applyJurusanToRecordQuery($prestasiQuery, $jurusan);
        $this->applyJurusanToRecordQuery($pelanggaranQuery, $jurusan);
        $this->applyKelasToRecordQuery($prestasiQuery, $kodeKelas, $semester);
        $this->applyKelasToRecordQuery($pelanggaranQuery, $kodeKelas, $semester);

        $ringkasan = [
            'total_siswa' => $totalSiswa,
            'total_siswa_dengan_catatan' => tap($this->siswaDenganCatatanQuery(), function ($query) use ($jurusan, $kodeKelas, $semester) {
                    $this->applyJurusanToRecordQuery($query, $jurusan);
                    $this->applyKelasToRecordQuery($query, $kodeKelas, $semester);
                })
                ->when($semester, fn($q) => $q->where('tr_prestasi_pelanggaran_siswa.KODE_TA', $semester))
                ->distinct()->count('ID_SISWA_TERCATAT'),
            'total_siswa_dengan_prestasi' => $this->applyKelasToSiswaQuery(
                    $this->applyJurusanToSiswaQuery($this->siswaDenganPrestasiQuery(), $jurusan),
                    $kodeKelas,
                    $semester,
                )
                ->when($semester, function ($q) use ($semester) {
                    $q->whereHas('prestasiPelanggaranSiswas', function ($sq) use ($semester) {
                        $this->applyPrestasiRecordConstraint($sq);
                        $sq->where('KODE_TA', $semester);
                    });
                })
                ->count(),
            'total_siswa_dengan_pelanggaran' => $this->applyKelasToSiswaQuery(
                    $this->applyJurusanToSiswaQuery($this->siswaDenganPelanggaranQuery(), $jurusan),
                    $kodeKelas,
                    $semester,
                )
                ->when($semester, function ($q) use ($semester) {
                    $q->whereHas('prestasiPelanggaranSiswas', function ($sq) use ($semester) {
                        $this->applyPelanggaranRecordConstraint($sq);
                        $sq->where('KODE_TA', $semester);
                    });
                })
                ->count(),
            'total_data_prestasi' => (clone $prestasiQuery)->count(),
            'total_data_pelanggaran' => (clone $pelanggaranQuery)->count(),
            'total_poin_prestasi' => (int) ((clone $prestasiQuery)->sum('POIN_PRESTASI_SISWA') ?? 0),
            'total_poin_pelanggaran' => (int) ((clone $pelanggaranQuery)->sum('POIN_PELANGGARAN') ?? 0),
        ];

        $ringkasan['total_poin_bersih'] = $ringkasan['total_poin_prestasi'] - $ringkasan['total_poin_pelanggaran'];

       $siswaRisiko = $this->applyKelasToSiswaQuery($this->applyJurusanToSiswaQuery($this->buildSiswaDashboardQuery(), $jurusan), $kodeKelas, $semester)
            ->whereHas('prestasiPelanggaranSiswas', function ($query) use ($semester) {
                $this->applyPelanggaranRecordConstraint($query);
                if ($semester) $query->where('KODE_TA', $semester);
            })
            ->with(['prestasiPelanggaranSiswas.tahunAjaran'])
            ->orderByDesc('total_poin_pelanggaran')
            ->orderByDesc('total_data_pelanggaran')
            ->orderByDesc('total_poin_prestasi')
            ->orderBy('NAMA_SISWA_TETAP')
            ->limit($highRiskLimit)
            ->get()
            ->map(fn (Siswa $siswa) => $this->formatDashboardStudent($siswa, true))
            ->values();

       $siswaPrestasiTeratas = $this->applyKelasToSiswaQuery($this->applyJurusanToSiswaQuery($this->buildSiswaDashboardQuery(), $jurusan), $kodeKelas, $semester)
            ->whereHas('prestasiPelanggaranSiswas', function ($query) use ($semester) {
                $this->applyPrestasiRecordConstraint($query);
                // Filter KODE_TA di dalam whereHas sangat penting!
                if ($semester) $query->where('KODE_TA', $semester);
            })
            ->orderByDesc('total_poin_prestasi')
            ->orderByDesc('total_data_prestasi')
            ->orderBy('NAMA_SISWA_TETAP')
            ->limit($leaderboardLimit)
            ->get()
            ->map(fn (Siswa $siswa) => $this->formatDashboardStudent($siswa, false))
            ->values();

        $siswaPaginator = $this->applyKelasToSiswaQuery($this->applyJurusanToSiswaQuery($this->buildSiswaDashboardQuery(), $jurusan), $kodeKelas, $semester)
            ->orderBy('NAMA_SISWA_TETAP')
            ->paginate($perPage)
            ->through(fn (Siswa $siswa) => $this->formatDashboardStudent($siswa, true));

  return ApiResponse::success([
        'ringkasan' => $ringkasan,
        'siswa_risiko' => $siswaRisiko,
        'siswa_prestasi_teratas' => $siswaPrestasiTeratas,
        'siswa' => [
            'data' => $siswaPaginator->items(),
            'current_page' => $siswaPaginator->currentPage(),
            'last_page' => $siswaPaginator->lastPage(),
            'per_page' => $siswaPaginator->perPage(),
            'total' => $siswaPaginator->total(),
        ],
        'tren_statistik' => $this->getTrenStatistik($jurusan, $kodeKelas, $semester),

        'distribusi_kategori' => tap(PrestasiPelanggaranSiswa::query(), function ($query) use ($jurusan, $kodeKelas, $semester) {
                $this->applyJurusanToRecordQuery($query, $jurusan);
                $this->applyKelasToRecordQuery($query, $kodeKelas, $semester);
            })
            ->when($semester, fn($q) => $q->where('tr_prestasi_pelanggaran_siswa.KODE_TA', $semester))
            ->join('ref_pelanggaran', 'tr_prestasi_pelanggaran_siswa.NAMA_PELANGGARAN_SISWA', '=', 'ref_pelanggaran.NAMA_PELANGGARAN')
            ->select('ref_pelanggaran.JENIS_PELANGGARAN as label')
            ->selectRaw('count(*) as total')
            ->groupBy('ref_pelanggaran.JENIS_PELANGGARAN')
            ->get(),

        'distribusi_prestasi' => tap(PrestasiPelanggaranSiswa::query(), function ($query) use ($jurusan, $kodeKelas, $semester) {
                $this->applyJurusanToRecordQuery($query, $jurusan);
                $this->applyKelasToRecordQuery($query, $kodeKelas, $semester);
            })
            ->when($semester, fn($q) => $q->where('tr_prestasi_pelanggaran_siswa.KODE_TA', $semester))
            ->join('ref_prestasi', 'tr_prestasi_pelanggaran_siswa.NAMA_PRESTASI_SISWA', '=', 'ref_prestasi.NAMA_PRESTASI')
            ->select('ref_prestasi.JENIS_PRESTASI as label')
            ->selectRaw('count(*) as total')
            ->groupBy('ref_prestasi.JENIS_PRESTASI')
            ->get(),

        'pareto_pelanggaran' => tap(PrestasiPelanggaranSiswa::query(), function ($query) use ($jurusan, $kodeKelas, $semester) {
                $this->applyJurusanToRecordQuery($query, $jurusan);
                $this->applyKelasToRecordQuery($query, $kodeKelas, $semester);
            })
            ->when($semester, fn($q) => $q->where('tr_prestasi_pelanggaran_siswa.KODE_TA', $semester))
            ->join('ref_pelanggaran', 'tr_prestasi_pelanggaran_siswa.NAMA_PELANGGARAN_SISWA', '=', 'ref_pelanggaran.NAMA_PELANGGARAN')
            ->select(
                'tr_prestasi_pelanggaran_siswa.NAMA_PELANGGARAN_SISWA as label',
                'ref_pelanggaran.JENIS_PELANGGARAN as category'
            )
            ->selectRaw('COUNT(*) as total')
            ->whereNotNull('tr_prestasi_pelanggaran_siswa.NAMA_PELANGGARAN_SISWA')
            ->groupBy('tr_prestasi_pelanggaran_siswa.NAMA_PELANGGARAN_SISWA', 'ref_pelanggaran.JENIS_PELANGGARAN')
            ->orderByDesc('total')
            ->limit(10)
            ->get(),

        'pareto_prestasi' => tap(PrestasiPelanggaranSiswa::query(), function ($query) use ($jurusan, $kodeKelas, $semester) {
                $this->applyJurusanToRecordQuery($query, $jurusan);
                $this->applyKelasToRecordQuery($query, $kodeKelas, $semester);
            })
            ->when($semester, fn($q) => $q->where('tr_prestasi_pelanggaran_siswa.KODE_TA', $semester))
            ->join('ref_prestasi', 'tr_prestasi_pelanggaran_siswa.NAMA_PRESTASI_SISWA', '=', 'ref_prestasi.NAMA_PRESTASI')
            ->select(
                'tr_prestasi_pelanggaran_siswa.NAMA_PRESTASI_SISWA as label',
                'ref_prestasi.JENIS_PRESTASI as category'
            )
            ->selectRaw('COUNT(*) as total')
            ->whereNotNull('tr_prestasi_pelanggaran_siswa.NAMA_PRESTASI_SISWA')
            ->groupBy('tr_prestasi_pelanggaran_siswa.NAMA_PRESTASI_SISWA', 'ref_prestasi.JENIS_PRESTASI')
            ->orderByDesc('total')
            ->limit(10)
            ->get(),

        'distribusi_jurusan' => tap(PrestasiPelanggaranSiswa::query(), function ($query) use ($jurusan, $kodeKelas, $semester) {
                $this->applyJurusanToRecordQuery($query, $jurusan);
                $this->applyKelasToRecordQuery($query, $kodeKelas, $semester);
            })
            ->when($semester, fn($q) => $q->where('tr_prestasi_pelanggaran_siswa.KODE_TA', $semester))
            ->join('mst_siswa', 'tr_prestasi_pelanggaran_siswa.ID_SISWA_TERCATAT', '=', 'mst_siswa.ID_SISWA_TETAP')
            ->join('ref_program_keahlian', 'mst_siswa.ID_PROG_KEAHLIAN', '=', 'ref_program_keahlian.ID_PROG_KEAHLIAN')
            ->whereNull('mst_siswa.TAHUN_LULUS')
            ->where('mst_siswa.IS_DELETE', 0)
            ->select('ref_program_keahlian.NAMA_PROG_KEAHLIAN as label')
            ->selectRaw('SUM(POIN_PRESTASI_SISWA) as prestasi')
            ->selectRaw('SUM(POIN_PELANGGARAN) as pelanggaran')
            ->groupBy('ref_program_keahlian.NAMA_PROG_KEAHLIAN')
            ->get(),

        'populasi_risiko' => $this->getPopulasiRisiko($jurusan, $kodeKelas),

       'top_5_kelas_prestasi' => tap(PrestasiPelanggaranSiswa::query(), function ($query) use ($jurusan, $kodeKelas, $semester) {
                $this->applyJurusanToRecordQuery($query, $jurusan);
                $this->applyKelasToRecordQuery($query, $kodeKelas, $semester);
            })
            ->when($semester, fn($q) => $q->where('tr_prestasi_pelanggaran_siswa.KODE_TA', $semester))
            ->join('mst_siswa', 'tr_prestasi_pelanggaran_siswa.ID_SISWA_TERCATAT', '=', 'mst_siswa.ID_SISWA_TETAP')
            ->join('siswa_kelas', function($join) {
                $join->on('mst_siswa.ID_SISWA_TETAP', '=', 'siswa_kelas.ID_SISWA_TETAP')
                     ->on('tr_prestasi_pelanggaran_siswa.KODE_TA', '=', 'siswa_kelas.KODE_TA');
            })
            ->join('mst_kelas', 'siswa_kelas.ID_KELAS', '=', 'mst_kelas.ID_KELAS')
            ->select('mst_kelas.KODE_KELAS as label')
            ->selectRaw('SUM(tr_prestasi_pelanggaran_siswa.POIN_PRESTASI_SISWA) as total') // Ubah ke poin prestasi
            ->whereNotNull('tr_prestasi_pelanggaran_siswa.NAMA_PRESTASI_SISWA')
            ->groupBy('mst_kelas.KODE_KELAS')
            ->orderByDesc('total')
            ->limit(5)
            ->get(),

            'list_semester' => TahunAjaran::query()
                    ->orderByDesc('KODE_TA')
                    ->get()
                    ->map(fn($ta) => [
                        'value' => (string) $ta->KODE_TA,
                        'label' => "{$ta->TA} - {$ta->SEMESTER}",
                        'IS_CURRENT' => $ta->IS_CURRENT,
                    ]),
            'list_jurusan' => $this->listJurusan(),
            'list_kelas' => $this->listKelas(),
        ], 'Data dashboard Guru BK berhasil dimuat');
    }

    private function activeSiswaQuery(): Builder
    {
        return Siswa::query()
            ->whereNull('TAHUN_LULUS')
            ->where(function ($query) {
                $query->whereNull('IS_DELETE')
                    ->orWhere('IS_DELETE', 0);
            });
    }

  private function buildSiswaDashboardQuery(): Builder
    {
        $semester = request()->query('semester');

        return $this->activeSiswaQuery()
            ->with(['siswaKelas.kelas.tingkat', 'programKeahlian'])
            ->withCount([
                'prestasiPelanggaranSiswas as total_data_prestasi' => function ($query) use ($semester) {
                    $this->applyPrestasiRecordConstraint($query);
                    if ($semester) $query->where('KODE_TA', $semester);
                },
                'prestasiPelanggaranSiswas as total_data_pelanggaran' => function ($query) use ($semester) {
                    $this->applyPelanggaranRecordConstraint($query);
                    if ($semester) $query->where('KODE_TA', $semester);
                },
            ])
            ->withSum([
                'prestasiPelanggaranSiswas as total_poin_prestasi' => function ($query) use ($semester) {
                    $this->applyPrestasiRecordConstraint($query);
                    if ($semester) $query->where('KODE_TA', $semester);
                },
            ], 'POIN_PRESTASI_SISWA')
            ->withSum([
                'prestasiPelanggaranSiswas as total_poin_pelanggaran' => function ($query) use ($semester) {
                    $this->applyPelanggaranRecordConstraint($query);
                    if ($semester) $query->where('KODE_TA', $semester);
                },
            ], 'POIN_PELANGGARAN');
    }

    private function siswaDenganCatatanQuery(): Builder
    {
        return PrestasiPelanggaranSiswa::query()
            ->whereHas('siswa', fn (Builder $query) => $query->whereNull('TAHUN_LULUS'))
            ->where(function ($query) {
                $query->where(function ($builder) {
                    $this->applyPrestasiRecordConstraint($builder);
                })->orWhere(function ($builder) {
                    $this->applyPelanggaranRecordConstraint($builder);
                });
            });
    }

    private function siswaDenganPrestasiQuery(): Builder
    {
        return $this->activeSiswaQuery()
            ->whereHas('prestasiPelanggaranSiswas', function ($query) {
                $this->applyPrestasiRecordConstraint($query);
            });
    }

    private function siswaDenganPelanggaranQuery(): Builder
    {
        return $this->activeSiswaQuery()
            ->whereHas('prestasiPelanggaranSiswas', function ($query) {
                $this->applyPelanggaranRecordConstraint($query);
            });
    }

    private function prestasiQuery(): Builder
    {
        return PrestasiPelanggaranSiswa::query()
            ->whereHas('siswa', fn (Builder $query) => $query->whereNull('TAHUN_LULUS'))
            ->where(function ($query) {
                $this->applyPrestasiRecordConstraint($query);
            });
    }

    private function pelanggaranQuery(): Builder
    {
        return PrestasiPelanggaranSiswa::query()
            ->whereHas('siswa', fn (Builder $query) => $query->whereNull('TAHUN_LULUS'))
            ->where(function ($query) {
                $this->applyPelanggaranRecordConstraint($query);
            });
    }

    private function applyJurusanToSiswaQuery(Builder $query, ?string $jurusan): Builder
    {
        if (! filled($jurusan) || $jurusan === 'all') {
            return $query;
        }

        return $query->whereHas('programKeahlian', fn (Builder $builder) => $builder->where('NAMA_PROG_KEAHLIAN', $jurusan));
    }

    private function applyKelasToSiswaQuery(Builder $query, ?string $kodeKelas, ?string $semester = null): Builder
    {
        $hasKelasFilter = filled($kodeKelas) && $kodeKelas !== 'all';
        $hasSemesterFilter = filled($semester) && $semester !== 'all';

        if (! $hasKelasFilter && ! $hasSemesterFilter) {
            return $query;
        }

        return $query->whereHas('siswaKelas', function (Builder $builder) use ($kodeKelas, $hasKelasFilter, $hasSemesterFilter, $semester) {
            $builder
                ->when($hasSemesterFilter, fn (Builder $q) => $q->where('KODE_TA', $semester))
                ->when($hasKelasFilter, fn (Builder $q) => $q->whereHas('kelas', fn (Builder $kelasQuery) => $kelasQuery->where('KODE_KELAS', $kodeKelas)));
        });
    }

    private function applyJurusanToRecordQuery(Builder $query, ?string $jurusan): Builder
    {
        $query->whereHas('siswa', fn (Builder $builder) => $builder->whereNull('TAHUN_LULUS'));

        if (! filled($jurusan) || $jurusan === 'all') {
            return $query;
        }

        return $query->whereHas('siswa.programKeahlian', fn (Builder $builder) => $builder->where('NAMA_PROG_KEAHLIAN', $jurusan));
    }

    private function applyKelasToRecordQuery(Builder $query, ?string $kodeKelas, ?string $semester = null): Builder
    {
        $hasKelasFilter = filled($kodeKelas) && $kodeKelas !== 'all';
        $hasSemesterFilter = filled($semester) && $semester !== 'all';

        if (! $hasKelasFilter && ! $hasSemesterFilter) {
            return $query;
        }

        return $query->whereHas('siswa.siswaKelas', function (Builder $builder) use ($kodeKelas, $hasKelasFilter, $hasSemesterFilter, $semester) {
            $builder
                ->when($hasSemesterFilter, fn (Builder $q) => $q->where('KODE_TA', $semester))
                ->when($hasKelasFilter, fn (Builder $q) => $q->whereHas('kelas', fn (Builder $kelasQuery) => $kelasQuery->where('KODE_KELAS', $kodeKelas)));
        });
    }

    private function listJurusan(): \Illuminate\Support\Collection
    {
        return $this->activeSiswaQuery()
            ->join('ref_program_keahlian', 'mst_siswa.ID_PROG_KEAHLIAN', '=', 'ref_program_keahlian.ID_PROG_KEAHLIAN')
            ->whereNotNull('ref_program_keahlian.NAMA_PROG_KEAHLIAN')
            ->where('ref_program_keahlian.NAMA_PROG_KEAHLIAN', '!=', '')
            ->distinct()
            ->orderBy('ref_program_keahlian.NAMA_PROG_KEAHLIAN')
            ->pluck('ref_program_keahlian.NAMA_PROG_KEAHLIAN')
            ->map(fn ($jurusan) => [
                'value' => $jurusan,
                'label' => $jurusan,
            ]);
    }

    private function listKelas(): \Illuminate\Support\Collection
    {
        return Kelas::query()
            ->where(function (Builder $query) {
                $query->whereNull('IS_DELETE')
                    ->orWhere('IS_DELETE', 0);
            })
            ->whereNotNull('KODE_KELAS')
            ->where('KODE_KELAS', '!=', '')
            ->distinct()
            ->orderBy('KODE_KELAS')
            ->pluck('KODE_KELAS')
            ->map(fn ($kodeKelas) => [
                'value' => $kodeKelas,
                'label' => $kodeKelas,
            ]);
    }

    private function applyPrestasiRecordConstraint(Builder $query): void
    {
        $query->whereNotNull('NAMA_PRESTASI_SISWA')
            ->where('NAMA_PRESTASI_SISWA', '!=', '');
    }

    private function applyPelanggaranRecordConstraint(Builder $query): void
    {
        $query->whereNotNull('NAMA_PELANGGARAN_SISWA')
            ->where('NAMA_PELANGGARAN_SISWA', '!=', '');
    }

   private function formatDashboardStudent(Siswa $siswa, bool $includeStatus): array
    {
        $latestSiswaKelas = $siswa->siswaKelas->sortByDesc('ID_SISWA_KELAS')->first();
        $kelas = $latestSiswaKelas?->kelas;
        $tingkat = $kelas?->tingkat;
        $totalPoinPrestasi = (int) ($siswa->total_poin_prestasi ?? 0);
        $totalPoinPelanggaran = (int) ($siswa->total_poin_pelanggaran ?? 0);
        $sisaPoinPelanggaran = $this->capPoinSp($totalPoinPelanggaran - $totalPoinPrestasi);
        $semester = request()->query('semester');
        $riwayatPrestasi = $siswa->prestasiPelanggaranSiswas()
            ->when($semester, fn($q) => $q->where('KODE_TA', $semester))
            ->whereNotNull('NAMA_PRESTASI_SISWA')
            ->get()
            ->map(fn ($item) => [
                'JUDUL' => $item->NAMA_PRESTASI_SISWA,
                'POIN' => (int) $item->POIN_PRESTASI_SISWA,
                'TA_SEMESTER' => ($item->tahunAjaran?->TA ?? '-') . ' - ' . ($item->tahunAjaran?->SEMESTER ?? '-'),
            ])->values();

        $riwayatPelanggaran = $siswa->prestasiPelanggaranSiswas()
            ->when($semester, fn($q) => $q->where('tr_prestasi_pelanggaran_siswa.KODE_TA', $semester))
            ->join('ref_pelanggaran', 'tr_prestasi_pelanggaran_siswa.NAMA_PELANGGARAN_SISWA', '=', 'ref_pelanggaran.NAMA_PELANGGARAN')
            ->whereNotNull('tr_prestasi_pelanggaran_siswa.NAMA_PELANGGARAN_SISWA')
            ->select(
                'tr_prestasi_pelanggaran_siswa.*',
                'ref_pelanggaran.JENIS_PELANGGARAN as KATEGORI'
            )
            ->get()
            ->map(fn ($item) => [
                'NAMA_PELANGGARAN_SISWA' => $item->NAMA_PELANGGARAN_SISWA,
                'KATEGORI' => $item->KATEGORI,
                'POIN_PELANGGARAN' => (int) $item->POIN_PELANGGARAN,
                'TA_SEMESTER' => ($item->tahunAjaran?->TA ?? '-') . ' - ' . ($item->tahunAjaran?->SEMESTER ?? '-'),
            ])->values();

        $payload = [
            'ID_SISWA_TETAP' => $siswa->ID_SISWA_TETAP,
            'NAMA_SISWA_TETAP' => $siswa->NAMA_SISWA_TETAP,
            'NISN_SISWA' => $siswa->NISN_SISWA,
            'JURUSAN' => $siswa->programKeahlian?->NAMA_PROG_KEAHLIAN,
            'total_data_prestasi' => (int) ($siswa->total_data_prestasi ?? 0),
            'total_data_pelanggaran' => (int) ($siswa->total_data_pelanggaran ?? 0),
            'total_poin_prestasi' => $totalPoinPrestasi,
            'total_poin_pelanggaran' => $totalPoinPelanggaran,
            'total_poin_bersih' => $totalPoinPrestasi - $totalPoinPelanggaran,
            'sisa_poin_pelanggaran' => $sisaPoinPelanggaran,
            'riwayat_pelanggaran' => $riwayatPelanggaran,
            'riwayat_prestasi' => $riwayatPrestasi,
            'kelas' => $kelas ? [
                'ID_KELAS' => $kelas->ID_KELAS,
                'KODE_KELAS' => $kelas->KODE_KELAS,
            ] : null,
            'tingkat' => $tingkat ? [
                'ID_TINGKAT' => $tingkat->ID_TINGKAT,
                'NAMA_TINGKATAN' => $tingkat->NAMA_TINGKATAN,
            ] : null,
        ];

        if ($includeStatus) {
            $payload['status'] = $this->resolveRiskStatus($sisaPoinPelanggaran);
        }

        return $payload;
    }

    private function resolveRiskStatus(int $totalPoinPelanggaran): array
    {
        if ($totalPoinPelanggaran >= 76) {
            return [
                'label' => 'SP III',
                'tone' => 'danger',
                'rentang_poin' => '76 - 100',
            ];
        }

        if ($totalPoinPelanggaran >= 51) {
            return [
                'label' => 'SP II',
                'tone' => 'warning',
                'rentang_poin' => '51 - 75',
            ];
        }

        if ($totalPoinPelanggaran >= 31) {
            return [
                'label' => 'SP I',
                'tone' => 'attention',
                'rentang_poin' => '31 - 50',
            ];
        }

        return [
            'label' => 'Aman',
            'tone' => 'success',
            'rentang_poin' => '< 31',
        ];
    }

    private function formatAktivitasTerbaru(PrestasiPelanggaranSiswa $item): array
    {
        $siswa = $item->siswa;
        $latestSiswaKelas = $siswa?->siswaKelas?->sortByDesc('ID_SISWA_KELAS')->first();
        $kelas = $latestSiswaKelas?->kelas;
        $tingkat = $kelas?->tingkat;
        $isPrestasi = filled($item->NAMA_PRESTASI_SISWA);

        return [
            'ID_PRESTASI_PELANGGARAN_SISWA' => $item->ID_PRESTASI_PELANGGARAN_SISWA,
            'jenis_catatan' => $isPrestasi ? 'prestasi' : 'pelanggaran',
            'judul' => $isPrestasi ? $item->NAMA_PRESTASI_SISWA : $item->NAMA_PELANGGARAN_SISWA,
            'poin' => (int) ($isPrestasi ? $item->POIN_PRESTASI_SISWA : $item->POIN_PELANGGARAN),
            'KODE_TA' => $item->KODE_TA,
            'tahun_ajaran' => $item->tahunAjaran ? [
                'KODE_TA' => $item->tahunAjaran->KODE_TA,
                'TA' => $item->tahunAjaran->TA,
                'SEMESTER' => $item->tahunAjaran->SEMESTER,
            ] : null,
            'siswa' => $siswa ? [
                'ID_SISWA_TETAP' => $siswa->ID_SISWA_TETAP,
                'NAMA_SISWA_TETAP' => $siswa->NAMA_SISWA_TETAP,
                'NISN_SISWA' => $siswa->NISN_SISWA,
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

    private function getTrenStatistik(?string $jurusan = null, ?string $kodeKelas = null, ?string $semester = null): \Illuminate\Support\Collection
    {
        return tap(PrestasiPelanggaranSiswa::query(), function ($query) use ($jurusan, $kodeKelas, $semester) {
                $this->applyJurusanToRecordQuery($query, $jurusan);
                $this->applyKelasToRecordQuery($query, $kodeKelas, $semester);
            })
            ->when($semester, fn($q) => $q->where('tr_prestasi_pelanggaran_siswa.KODE_TA', $semester))
            ->select('KODE_TA')
            ->selectRaw('SUM(POIN_PRESTASI_SISWA) as total_poin_prestasi')
            ->selectRaw('SUM(POIN_PELANGGARAN) as total_poin_pelanggaran')
            ->selectRaw('COUNT(NAMA_PRESTASI_SISWA) as count_prestasi')
            ->selectRaw('COUNT(NAMA_PELANGGARAN_SISWA) as count_pelanggaran')
            ->with('tahunAjaran')
            ->groupBy('KODE_TA')
            ->orderBy('KODE_TA', 'asc')
            ->get()
            ->map(fn($item) => [
                'unique_key' => (string) $item->KODE_TA,
                'label' => $item->tahunAjaran
                    ? "{$item->tahunAjaran->TA} - {$item->tahunAjaran->SEMESTER}"
                    : "TA {$item->KODE_TA}",
                'subLabel' => $item->tahunAjaran ? $item->tahunAjaran->SEMESTER : "",
                'prestasi' => (int) $item->total_poin_prestasi,
                'pelanggaran' => (int) $item->total_poin_pelanggaran,
                'count_prestasi' => (int) $item->count_prestasi,
                'count_pelanggaran' => (int) $item->count_pelanggaran,
            ]);
    }

 private function getPopulasiRisiko(?string $jurusan = null, ?string $kodeKelas = null): array
    {
        $semester = request()->query('semester');
        $riskSemester = filled($semester) ? $semester : null;

        $dataSiswa = $this->applyKelasToSiswaQuery(
                $this->applyJurusanToSiswaQuery(
                    $this->activeSiswaQuery()
                        ->whereHas('prestasiPelanggaranSiswas', function (Builder $query) use ($riskSemester) {
                            $this->applyPelanggaranRecordConstraint($query);
                            $query->when($riskSemester, fn (Builder $q) => $q->where('KODE_TA', $riskSemester));
                        })
                        ->withSum([
                            'prestasiPelanggaranSiswas as total_poin_pelanggaran' => function (Builder $query) use ($riskSemester) {
                                $this->applyPelanggaranRecordConstraint($query);
                                $query->when($riskSemester, fn (Builder $q) => $q->where('KODE_TA', $riskSemester));
                            },
                        ], 'POIN_PELANGGARAN')
                        ->withSum([
                            'prestasiPelanggaranSiswas as total_poin_prestasi' => function (Builder $query) use ($riskSemester) {
                                $this->applyPrestasiRecordConstraint($query);
                                $query->when($riskSemester, fn (Builder $q) => $q->where('KODE_TA', $riskSemester));
                            },
                        ], 'POIN_PRESTASI_SISWA'),
                    $jurusan,
                ),
                $kodeKelas,
                $riskSemester,
            )
            ->get();

        $counts = [
            'SP I'   => 0,
            'SP II'  => 0,
            'SP III' => 0,
        ];

        foreach ($dataSiswa as $siswa) {
            $sisaPoinPelanggaran = $this->capPoinSp((int) $siswa->total_poin_pelanggaran - (int) $siswa->total_poin_prestasi);
            $status = $this->resolveRiskStatus($sisaPoinPelanggaran);
            $label = $status['label'];
            if (isset($counts[$label])) {
                $counts[$label]++;
            }
        }

        return collect($counts)->map(fn($val, $key) => [
            'label' => $key,
            'total' => $val,
            'fill'  => $this->getColorByStatus($key)
        ])->values()->toArray();
    }

    private function capPoinSp(int $poin): int
    {
        return min(max($poin, 0), 100);
    }

    private function getColorByStatus(string $label): string
    {
        return match($label) {
            'SP III' => '#c62828',
            'SP II'  => '#eda60f',
            'SP I'   => '#265f9c',
            default           => '#2e7d32',
        };
    }
}
