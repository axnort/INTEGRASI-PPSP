<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Exports\ArahTujuanPembelajaranExport;
use App\Http\Requests\Kurikulum\StoreMstArahTujuanPembelajaranRequest;
use App\Http\Requests\Kurikulum\UpdateMstArahTujuanPembelajaranRequest;
use App\Http\Resources\Kurikulum\MstArahTujuanPembelajaranResource;
use App\Http\Resources\Kurikulum\MstTujuanPembelajaranResource;
use App\Models\Kurikulum\GuruMapel;
use App\Models\Kurikulum\MstArahTujuanPembelajaran;
use App\Models\Kurikulum\MstTujuanPembelajaran;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Maatwebsite\Excel\Facades\Excel;

class MstArahTujuanPembelajaranController extends Controller
{
    public function index(Request $request)
    {
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);
        $mstArahTujuanPembelajaran = MstArahTujuanPembelajaran::with('tujuanPembelajaran.capaianPembelajaran', 'guru.mapel.tahunAjaran')
            ->where('IS_DELETE', 0);

        if ($request->filled('ID_GURU_MAPEL')) {
            $mstArahTujuanPembelajaran->where('ID_GURU_MAPEL', $request->ID_GURU_MAPEL);
        } elseif ($request->filled('KODE_MAPEL_LIST')) {
            $kodeMapelList = $this->parseKodeMapelList($request->KODE_MAPEL_LIST);
            $guruMapel = $this->currentGuruMapelIds($request);
            $mstArahTujuanPembelajaran->whereIn('ID_GURU_MAPEL', $guruMapel->all())
                ->whereHas('guru.mapel', function ($query) use ($kodeMapelList, $request) {
                    $query->whereIn('KODE_MAPEL', $kodeMapelList);
                    $this->applyMapelTaSemesterFilters($query, $request);
                });
        } elseif ($request->filled('NAMA_MAPEL')) {
            $namaMapel = $request->input('NAMA_MAPEL');
            $guruMapel = $this->currentGuruMapelIds($request);
            $mstArahTujuanPembelajaran->whereIn('ID_GURU_MAPEL', $guruMapel->all());
            $mstArahTujuanPembelajaran->whereHas('guru.mapel', function ($query) use ($namaMapel, $request) {
                $query->where('NAMA_MAPEL', $namaMapel);
                $this->applyMapelTaSemesterFilters($query, $request);
            });
        } elseif ($request->hasAny(['KODE_MAPEL', 'kode_mapel', 'ID_MAPEL', 'id_mapel'])) {
            $kodeMapel = $request->input('KODE_MAPEL') ?? $request->input('kode_mapel') ?? $request->input('ID_MAPEL') ?? $request->input('id_mapel');
            if ($kodeMapel) {
                $mstArahTujuanPembelajaran->whereHas('guru.mapel', function ($query) use ($kodeMapel) {
                    $query->where('KODE_MAPEL', $kodeMapel);
                });
            }
        } else {
            $guruMapel = $this->currentGuruMapelIds($request);

            if ($guruMapel->isEmpty()) {
                return response()->json([
                    'message' => 'Belum ada Guru Mapel',
                    'data' => [],
                    'meta' => [
                        'page' => 1,
                        'pages' => 1,
                        'per_page' => $perPage,
                        'total' => 0,
                    ],
                ], 404);
            }

            $mstArahTujuanPembelajaran->whereIn('ID_GURU_MAPEL', $guruMapel->all());
        }

        $mstArahTujuanPembelajaran->orderBy('ID_ATP', 'desc');

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $mstArahTujuanPembelajaran = $mstArahTujuanPembelajaran->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data ATP berhasil diambil',
            'data' => MstArahTujuanPembelajaranResource::collection($mstArahTujuanPembelajaran->getCollection()),
            'meta' => [
                'page' => $mstArahTujuanPembelajaran->currentPage(),
                'pages' => $mstArahTujuanPembelajaran->lastPage(),
                'per_page' => $mstArahTujuanPembelajaran->perPage(),
                'total' => $mstArahTujuanPembelajaran->total(),
            ],
        ], 200);
    }

    public function store(StoreMstArahTujuanPembelajaranRequest $request)
    {
        $guruMapel = $this->currentGuruMapelIds($request);

        if ($guruMapel->isEmpty()) {
            return response()->json([
                'message' => 'Guru mapel tidak ditemukan untuk pengguna saat ini',
            ], 400);
        }

        $validated = $request->validated();

        $targetGuruMapelIds = $this->resolveTargetGuruMapelIds($request, $validated, $guruMapel);

        if ($targetGuruMapelIds->isEmpty()) {
            return response()->json([
                'message' => 'Guru mapel tidak valid untuk pengguna saat ini',
            ], 422);
        }

        $createdAtp = collect();

        DB::transaction(function () use ($validated, $targetGuruMapelIds, $createdAtp) {
            foreach ($targetGuruMapelIds as $guruMapelId) {
                $data = $validated;
                $data['ID_GURU_MAPEL'] = (int) $guruMapelId;
                $data['IS_DELETE'] = 0;

                $mstArahTujuanPembelajaran = MstArahTujuanPembelajaran::create($data);
                $mstArahTujuanPembelajaran->load('tujuanPembelajaran.capaianPembelajaran', 'guru.mapel');
                $createdAtp->push($mstArahTujuanPembelajaran);
            }
        });

        return response()->json([
            'message' => $createdAtp->count() > 1
                ? 'Data ATP berhasil ditambahkan untuk beberapa Guru Mapel'
                : 'Data ATP berhasil ditambahkan',
            'data' => new MstArahTujuanPembelajaranResource($createdAtp->first()),
            'created' => MstArahTujuanPembelajaranResource::collection($createdAtp),
            'created_count' => $createdAtp->count(),
        ], 201);
    }

    public function show(MstArahTujuanPembelajaran $mstArahTujuanPembelajaran)
    {
        if ($mstArahTujuanPembelajaran->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data tidak ditemukan',
            ], 404);
        }

        $mstArahTujuanPembelajaran->load('tujuanPembelajaran.capaianPembelajaran', 'guru.mapel');

        return response()->json([
            'message' => 'Data ATP berhasil diambil',
            'data' => new MstArahTujuanPembelajaranResource($mstArahTujuanPembelajaran),
        ], 200);
    }

    public function update(UpdateMstArahTujuanPembelajaranRequest $request, MstArahTujuanPembelajaran $mstArahTujuanPembelajaran)
    {
        if ($mstArahTujuanPembelajaran->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data sudah dihapus',
            ], 400);
        }

        $validated = $request->validated();

        $mstArahTujuanPembelajaran->update($validated);
        $mstArahTujuanPembelajaran->load('tujuanPembelajaran.capaianPembelajaran', 'guru.mapel');

        return response()->json([
            'message' => 'Data ATP berhasil diupdate',
            'data' => new MstArahTujuanPembelajaranResource($mstArahTujuanPembelajaran),
        ], 200);
    }

    public function destroy(MstArahTujuanPembelajaran $mstArahTujuanPembelajaran)
    {
        if ($mstArahTujuanPembelajaran->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data sudah dihapus',
            ], 200);
        }

        $mstArahTujuanPembelajaran->update([
            'IS_DELETE' => 1,
        ]);

        return response()->json([
            'message' => 'Data ATP berhasil dihapus',
        ], 200);
    }

    public function search(Request $request)
    {
        $keyword = trim((string) $request->keyword);
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);
        $guruMapel = $this->currentGuruMapelIds($request);

        if (!$request->filled('ID_GURU_MAPEL') && !$request->filled('KODE_MAPEL') && !$request->filled('ID_MAPEL') && !$request->filled('KODE_MAPEL_LIST') && !$request->filled('NAMA_MAPEL') && $guruMapel->isEmpty()) {
            return response()->json([
                'message' => 'Data ATP berhasil diambil',
                'data' => [],
                'meta' => [
                    'page' => 1,
                    'pages' => 1,
                    'per_page' => $perPage,
                    'total' => 0,
                ],
            ], 200);
        }

        $mstArahTujuanPembelajaran = MstArahTujuanPembelajaran::with('tujuanPembelajaran.capaianPembelajaran', 'guru.mapel.tahunAjaran')
            ->where('IS_DELETE', 0)
            ->when($request->filled('ID_GURU_MAPEL'), function ($query) use ($request) {
                $query->where('ID_GURU_MAPEL', $request->ID_GURU_MAPEL);
            })
            ->when($request->filled('KODE_MAPEL_LIST'), function ($query) use ($request) {
                $kodeMapelList = $this->parseKodeMapelList($request->KODE_MAPEL_LIST);
                $guruMapel = $this->currentGuruMapelIds($request);
                $query->whereIn('ID_GURU_MAPEL', $guruMapel->all())
                    ->whereHas('guru.mapel', function ($mapelQuery) use ($kodeMapelList, $request) {
                        $mapelQuery->whereIn('KODE_MAPEL', $kodeMapelList);
                        $this->applyMapelTaSemesterFilters($mapelQuery, $request);
                    });
            })
            ->when($request->filled('NAMA_MAPEL'), function ($query) use ($request) {
                $guruMapel = $this->currentGuruMapelIds($request);
                $query->whereIn('ID_GURU_MAPEL', $guruMapel->all())
                    ->whereHas('guru.mapel', function ($mapelQuery) use ($request) {
                        $mapelQuery->where('NAMA_MAPEL', $request->NAMA_MAPEL);
                        $this->applyMapelTaSemesterFilters($mapelQuery, $request);
                    });
            })
            ->when($request->filled('KODE_MAPEL') || $request->filled('ID_MAPEL'), function ($query) use ($request) {
                $kodeMapel = $request->input('KODE_MAPEL', $request->input('ID_MAPEL'));
                $query->whereHas('guru.mapel', function ($mapelQuery) use ($kodeMapel) {
                    $mapelQuery->where('KODE_MAPEL', $kodeMapel);
                });
            })
            ->when(!$request->filled('ID_GURU_MAPEL') && !$request->filled('KODE_MAPEL') && !$request->filled('ID_MAPEL') && !$request->filled('KODE_MAPEL_LIST') && !$request->filled('NAMA_MAPEL'), function ($query) use ($guruMapel) {
                $query->whereIn('ID_GURU_MAPEL', $guruMapel->all());
            })
            ->when($keyword !== '', function ($query) use ($keyword) {
                $query->where(function ($query) use ($keyword) {
                    $query->where('DESKRIPSI_ATP', 'like', '%' . $keyword . '%');
                    // ->orWhereHas('tujuanPembelajaran', function ($query) use ($keyword) {
                    //     $query->where('DESKRIPSI_TUJUAN_PEMB', 'like', '%' . $keyword . '%');
                    // });
                });
            })
            ->orderBy('ID_ATP', 'desc');

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $mstArahTujuanPembelajaran = $mstArahTujuanPembelajaran->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data ATP ditemukan',
            'data' => MstArahTujuanPembelajaranResource::collection($mstArahTujuanPembelajaran->getCollection()),
            'meta' => [
                'page' => $mstArahTujuanPembelajaran->currentPage(),
                'pages' => $mstArahTujuanPembelajaran->lastPage(),
                'per_page' => $mstArahTujuanPembelajaran->perPage(),
                'total' => $mstArahTujuanPembelajaran->total(),
            ],
        ], 200);
    }

    public function export(Request $request)
    {
        $idGuruMapel = $this->currentGuruMapelIds($request)->all();

        if ($request->filled('ID_GURU_MAPEL')) {
            $idGuruMapel = [$request->ID_GURU_MAPEL];
        } elseif ($request->filled('KODE_MAPEL_LIST')) {
            $kodeMapelList = $this->parseKodeMapelList($request->KODE_MAPEL_LIST);
            $idGuruMapel = GuruMapel::whereIn('ID_GURU_MAPEL', $idGuruMapel)
                ->whereHas('mapel', function ($query) use ($kodeMapelList, $request) {
                    $query->whereIn('KODE_MAPEL', $kodeMapelList);
                    $this->applyMapelTaSemesterFilters($query, $request);
                })
                ->pluck('ID_GURU_MAPEL')
                ->toArray();
        } elseif ($request->filled('NAMA_MAPEL')) {
            $idGuruMapel = GuruMapel::whereIn('ID_GURU_MAPEL', $idGuruMapel)
                ->whereHas('mapel', function ($query) use ($request) {
                    $query->where('NAMA_MAPEL', $request->NAMA_MAPEL);
                    $this->applyMapelTaSemesterFilters($query, $request);
                })
                ->pluck('ID_GURU_MAPEL')
                ->toArray();
        } elseif ($request->filled('KODE_MAPEL') || $request->filled('ID_MAPEL')) {
            $kodeMapel = $request->input('KODE_MAPEL', $request->input('ID_MAPEL'));
            $idGuruMapel = GuruMapel::whereIn('ID_GURU_MAPEL', $idGuruMapel)
                ->whereHas('mapel', function ($query) use ($kodeMapel, $request) {
                    $query->where('KODE_MAPEL', $kodeMapel);
                    $this->applyMapelTaSemesterFilters($query, $request);
                })
                ->pluck('ID_GURU_MAPEL')
                ->toArray();
        }

        if (empty($idGuruMapel)) {
            $idGuruMapel = [-1];
        }

        return Excel::download(
            new ArahTujuanPembelajaranExport($idGuruMapel),
            "Alur_Tujuan_Pembelajaran.xlsx"
        );
    }

    public function tujuanPembelajaranOptions(Request $request)
    {
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 100);

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 100;
        }

        $tujuanPembelajaran = MstTujuanPembelajaran::with('capaianPembelajaran')
            ->where('IS_DELETE', 0)
            ->orderBy('ID_TUJUAN_PEMB', 'desc')
            ->paginate($perPage)
            ->appends($request->query());

        return response()->json([
            'message' => 'Data Tujuan Pembelajaran berhasil diambil',
            'data' => MstTujuanPembelajaranResource::collection($tujuanPembelajaran->getCollection()),
            'meta' => [
                'page' => $tujuanPembelajaran->currentPage(),
                'pages' => $tujuanPembelajaran->lastPage(),
                'per_page' => $tujuanPembelajaran->perPage(),
                'total' => $tujuanPembelajaran->total(),
            ],
        ], 200);
    }

    private function parseKodeMapelList(string $kodeMapelList): array
    {
        return collect(explode(',', $kodeMapelList))
            ->map(fn($value) => trim($value))
            ->filter()
            ->unique()
            ->values()
            ->all();
    }

    private function applyMapelTaSemesterFilters($query, Request $request): void
    {
        if ($request->filled('TA')) {
            $ta = (string) $request->TA;
            $query->whereHas('tahunAjaran', fn($refTaQuery) => $refTaQuery->where('TA', $ta));
        }

        if ($request->filled('SEMESTER')) {
            $semester = (string) $request->SEMESTER;
            $query->whereHas('tahunAjaran', fn($taQuery) => $taQuery->where('SEMESTER', $semester));
        }
    }

    private function currentGuruMapelIds(Request $request)
    {
        $nipKaryawan = $request->user()?->NIP_KARYAWAN;

        if (!$nipKaryawan) {
            return collect();
        }

        return GuruMapel::where('NIP_KARYAWAN', $nipKaryawan)->pluck('ID_GURU_MAPEL');
    }

    private function resolveTargetGuruMapelIds(Request $request, array $validated, Collection $guruMapelIds): Collection
    {
        $baseQuery = GuruMapel::with('mapel')
            ->whereIn('ID_GURU_MAPEL', $guruMapelIds->all());

        if (!empty($validated['ID_GURU_MAPEL'])) {
            $baseQuery->where('ID_GURU_MAPEL', (int) $validated['ID_GURU_MAPEL']);
        } elseif (!empty($validated['KODE_MAPEL'])) {
            $baseQuery->where('KODE_MAPEL', $validated['KODE_MAPEL']);
        } elseif (!empty($validated['NAMA_MAPEL'])) {
            $baseQuery->whereHas('mapel', fn ($query) => $query->where('NAMA_MAPEL', $validated['NAMA_MAPEL']));
        }

        $baseGuruMapel = $baseQuery->first();

        if (! $baseGuruMapel) {
            return collect();
        }

        $namaMapel = $baseGuruMapel->mapel?->NAMA_MAPEL;
        $normalizedNamaMapel = strtolower(trim((string) $namaMapel));

        if (! $baseGuruMapel->NIP_KARYAWAN || ! $namaMapel) {
            return collect([(int) $baseGuruMapel->ID_GURU_MAPEL]);
        }

        return GuruMapel::whereIn('ID_GURU_MAPEL', $guruMapelIds->all())
            ->where('NIP_KARYAWAN', $baseGuruMapel->NIP_KARYAWAN)
            ->whereHas('mapel', fn ($query) => $query->whereRaw('LOWER(TRIM(NAMA_MAPEL)) = ?', [$normalizedNamaMapel]))
            ->orderBy('ID_GURU_MAPEL')
            ->pluck('ID_GURU_MAPEL');
    }
}
