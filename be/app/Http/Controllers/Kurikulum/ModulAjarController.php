<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Exports\ModulAjarPdf;
use App\Http\Requests\Kurikulum\StoreModulAjarRequest;
use App\Http\Requests\Kurikulum\UpdateModulAjarRequest;
use App\Http\Resources\Kurikulum\ModulAjarResource;
use App\Models\Kurikulum\GuruMapel;
use App\Models\Kurikulum\ModulAjar;
use App\Models\Kurikulum\RefTa;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ModulAjarController extends Controller
{

    public function index(Request $request)
    {
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);
        $modulAjar = ModulAjar::with('kktps.atp.guru.mapel.tahunAjaran')
            ;

        if ($request->filled('ID_GURU_MAPEL')) {
            $modulAjar->whereHas('kktps.atp', function ($query) use ($request) {
                $query->where('ID_GURU_MAPEL', $request->ID_GURU_MAPEL);
            });
        } elseif ($request->filled('KODE_MAPEL_LIST')) {
            $kodeMapelList = collect(explode(',', (string) $request->KODE_MAPEL_LIST))
                ->map(fn($value) => trim($value))
                ->filter()
                ->values()
                ->all();
            $guruMapel = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect();
            $modulAjar->whereHas('kktps.atp', function ($query) use ($guruMapel, $kodeMapelList, $request) {
                $query->whereIn('ID_GURU_MAPEL', $guruMapel->all())
                    ->whereHas('guru.mapel', function ($mapelQuery) use ($kodeMapelList, $request) {
                        $mapelQuery->whereIn('KODE_MAPEL', $kodeMapelList);
                        $this->applyMapelTaSemesterFilters($mapelQuery, $request);
                    });
            });
        } elseif ($request->filled('NAMA_MAPEL')) {
            $guruMapel = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect();
            $modulAjar->whereHas('kktps.atp', function ($query) use ($guruMapel) {
                $query->whereIn('ID_GURU_MAPEL', $guruMapel->all());
            })->whereHas('kktps.atp.guru.mapel', function ($query) use ($request) {
                $query->where('NAMA_MAPEL', $request->NAMA_MAPEL);
                $this->applyMapelTaSemesterFilters($query, $request);
            });
        } elseif ($request->filled('KODE_MAPEL') || $request->filled('ID_MAPEL')) {
            $kodeMapel = $request->input('KODE_MAPEL', $request->input('ID_MAPEL'));
            $modulAjar->whereHas('kktps.atp.guru.mapel', function ($query) use ($kodeMapel) {
                $query->where('KODE_MAPEL', $kodeMapel);
            });
        } else {
            $guruMapel = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL');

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

            $modulAjar->whereHas('kktps.atp', function ($query) use ($guruMapel) {
                $query->whereIn('ID_GURU_MAPEL', $guruMapel->all());
            });
        }

        if ($request->filled('ID_KKTP')) {
            $modulAjar->whereHas('kktps', function ($query) use ($request) {
                $query->where('mst_kriteria_ketuntasan.ID_KKTP', $request->ID_KKTP);
            });
        }

        if ($request->filled('INTERVAL_NILAI')) {
            $modulAjar->whereHas('kktps', function ($query) use ($request) {
                $query->where('INTERVAL_NILAI', 'like', '%' . $request->INTERVAL_NILAI . '%');
            });
        }

        $modulAjar->orderBy('ID_MODUL_AJAR', 'desc');

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $modulAjar = $modulAjar->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data Modul Ajar berhasil diambil',
            'data' => ModulAjarResource::collection($modulAjar->getCollection()),
            'meta' => [
                'page' => $modulAjar->currentPage(),
                'pages' => $modulAjar->lastPage(),
                'per_page' => $modulAjar->perPage(),
                'total' => $modulAjar->total(),
            ],
        ], 200);
    }

    public function store(StoreModulAjarRequest $request)
    {
        $validated = $request->validated();

        $idKktp = $this->normalizeKktpIds($validated['ID_KKTP']);
        unset($validated['ID_KKTP']);

        $modulAjar = DB::transaction(function () use ($validated, $idKktp) {
            $modulAjar = ModulAjar::create($validated);
            $modulAjar->kktps()->sync($idKktp);

            return $modulAjar;
        });
        $modulAjar->load('kktps');

        return response()->json([
            'message' => 'Modul Ajar berhasil ditambahkan',
            'data' => new ModulAjarResource($modulAjar),
        ], 201);
    }

    public function show(ModulAjar $modulAjar)
    {
        $modulAjar->load('kktps.atp:ID_ATP,ID_GURU_MAPEL');

        return response()->json([
            'message' => 'Data Modul Ajar berhasil diambil',
            'data' => new ModulAjarResource($modulAjar),
        ], 200);
    }

    public function update(UpdateModulAjarRequest $request, ModulAjar $modulAjar)
    {
        $validated = $request->validated();

        $idKktp = $this->normalizeKktpIds($validated['ID_KKTP']);
        unset($validated['ID_KKTP']);

        DB::transaction(function () use ($modulAjar, $validated, $idKktp) {
            $modulAjar->update($validated);
            $modulAjar->kktps()->sync($idKktp);
        });
        $modulAjar->load('kktps');

        return response()->json([
            'message' => 'Modul Ajar berhasil diupdate',
            'data' => new ModulAjarResource($modulAjar),
        ], 200);
    }

    public function destroy(ModulAjar $modulAjar)
    {
        DB::transaction(function () use ($modulAjar) {
            $modulAjar->kktps()->detach();
            $modulAjar->delete();
        });

        return response()->json([
            'message' => 'Modul Ajar berhasil dihapus',
        ], 200);
    }

    public function search(Request $request)
    {
        $keyword = trim((string) $request->keyword);
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);
        $modulAjar = ModulAjar::with('kktps.atp.guru.mapel.tahunAjaran');

        if ($request->filled('ID_GURU_MAPEL')) {
            $modulAjar->whereHas('kktps.atp', function ($query) use ($request) {
                $query->where('ID_GURU_MAPEL', $request->ID_GURU_MAPEL);
            });
        } elseif ($request->filled('KODE_MAPEL_LIST')) {
            $kodeMapelList = collect(explode(',', (string) $request->KODE_MAPEL_LIST))
                ->map(fn($value) => trim($value))
                ->filter()
                ->values()
                ->all();
            $guruMapel = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect();
            $modulAjar->whereHas('kktps.atp', function ($query) use ($guruMapel, $kodeMapelList, $request) {
                $query->whereIn('ID_GURU_MAPEL', $guruMapel->all())
                    ->whereHas('guru.mapel', function ($mapelQuery) use ($kodeMapelList, $request) {
                        $mapelQuery->whereIn('KODE_MAPEL', $kodeMapelList);
                        $this->applyMapelTaSemesterFilters($mapelQuery, $request);
                    });
            });
        } elseif ($request->filled('NAMA_MAPEL')) {
            $guruMapel = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect();
            $modulAjar->whereHas('kktps.atp', function ($query) use ($guruMapel) {
                $query->whereIn('ID_GURU_MAPEL', $guruMapel->all());
            })->whereHas('kktps.atp.guru.mapel', function ($query) use ($request) {
                $query->where('NAMA_MAPEL', $request->NAMA_MAPEL);
                $this->applyMapelTaSemesterFilters($query, $request);
            });
        } elseif ($request->filled('KODE_MAPEL') || $request->filled('ID_MAPEL')) {
            $kodeMapel = $request->input('KODE_MAPEL', $request->input('ID_MAPEL'));
            $modulAjar->whereHas('kktps.atp.guru.mapel', function ($query) use ($kodeMapel) {
                $query->where('KODE_MAPEL', $kodeMapel);
            });
        } else {
            $guruMapel = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL');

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

            $modulAjar->whereHas('kktps.atp', function ($query) use ($guruMapel) {
                $query->whereIn('ID_GURU_MAPEL', $guruMapel->all());
            });
        }

        if ($request->filled('ID_KKTP')) {
            $modulAjar->whereHas('kktps', function ($query) use ($request) {
                $query->where('mst_kriteria_ketuntasan.ID_KKTP', $request->ID_KKTP);
            });
        }

        if ($request->filled('INTERVAL_NILAI')) {
            $modulAjar->whereHas('kktps', function ($query) use ($request) {
                $query->where('INTERVAL_NILAI', 'like', '%' . $request->INTERVAL_NILAI . '%');
            });
        }

        if ($keyword !== '') {
            $modulAjar->where(function ($query) use ($keyword) {
                $query->where('JUDUL_MODUL', 'like', '%' . $keyword . '%')
                    ->orWhere('KEGIATAN_AWAL', 'like', '%' . $keyword . '%');
            });
        }

        $modulAjar->orderBy('ID_MODUL_AJAR', 'desc');

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $modulAjar = $modulAjar->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data Modul Ajar ditemukan',
            'data' => ModulAjarResource::collection($modulAjar->getCollection()),
            'meta' => [
                'page' => $modulAjar->currentPage(),
                'pages' => $modulAjar->lastPage(),
                'per_page' => $modulAjar->perPage(),
                'total' => $modulAjar->total(),
            ],
        ], 200);
    }

    public function exportPdf(Request $request)
    {
        $validated = $request->validate([
            'keyword' => 'nullable|string|max:100',
            'INTERVAL_NILAI' => 'nullable|string|max:100',
            'ID_GURU_MAPEL' => 'nullable|integer|exists:guru_mapel,ID_GURU_MAPEL',
            'KODE_MAPEL' => 'nullable|string|exists:mst_mapel,KODE_MAPEL',
            'ID_MAPEL' => 'nullable|string|exists:mst_mapel,KODE_MAPEL',
            'KODE_MAPEL_LIST' => 'nullable|string',
            'NAMA_MAPEL' => 'nullable|string|max:100',
            'TA' => 'nullable|string|max:20',
            'SEMESTER' => 'nullable|string|max:20',
        ]);

        $query = ModulAjar::with([
            'kktps.atp.tujuanPembelajaran.capaianPembelajaran',
            'kktps.atp.guru.karyawan',
            'kktps.atp.guru.mapel.kurikulum',
            'kktps.atp.guru.mapel.tingkat',
        ]);

        if (!empty($validated['ID_GURU_MAPEL'])) {
            $query->whereHas('kktps.atp', function ($atpQuery) use ($validated) {
                $atpQuery->where('ID_GURU_MAPEL', $validated['ID_GURU_MAPEL']);
            });
            $scopeGuruMapel = GuruMapel::with(['mapel.tingkat'])->find($validated['ID_GURU_MAPEL']);
        } elseif (!empty($validated['KODE_MAPEL_LIST'])) {
            $kodeMapelList = collect(explode(',', (string) $validated['KODE_MAPEL_LIST']))
                ->map(fn($value) => trim($value))
                ->filter()
                ->values()
                ->all();
            $query->whereHas('kktps.atp.guru.mapel', function ($mapelQuery) use ($kodeMapelList, $request) {
                $mapelQuery->whereIn('KODE_MAPEL', $kodeMapelList);
                $this->applyMapelTaSemesterFilters($mapelQuery, $request);
            });
            $scopeGuruMapel = GuruMapel::with(['mapel.tingkat'])
                ->whereHas('mapel', function ($mapelQuery) use ($kodeMapelList, $request) {
                    $mapelQuery->whereIn('KODE_MAPEL', $kodeMapelList);
                    $this->applyMapelTaSemesterFilters($mapelQuery, $request);
                })
                ->first();
        } elseif (!empty($validated['NAMA_MAPEL'])) {
            $query->whereHas('kktps.atp.guru.mapel', function ($mapelQuery) use ($validated, $request) {
                $mapelQuery->where('NAMA_MAPEL', $validated['NAMA_MAPEL']);
                $this->applyMapelTaSemesterFilters($mapelQuery, $request);
            });
            $scopeGuruMapel = GuruMapel::with(['mapel.tingkat'])
                ->whereHas('mapel', function ($mapelQuery) use ($validated, $request) {
                    $mapelQuery->where('NAMA_MAPEL', $validated['NAMA_MAPEL']);
                    $this->applyMapelTaSemesterFilters($mapelQuery, $request);
                })
                ->first();
        } elseif (!empty($validated['KODE_MAPEL']) || !empty($validated['ID_MAPEL'])) {
            $kodeMapel = $validated['KODE_MAPEL'] ?? $validated['ID_MAPEL'];
            $query->whereHas('kktps.atp.guru.mapel', function ($mapelQuery) use ($kodeMapel) {
                $mapelQuery->where('KODE_MAPEL', $kodeMapel);
            });
            $scopeGuruMapel = GuruMapel::with(['mapel.tingkat'])->where('KODE_MAPEL', $kodeMapel)->first();
        } else {
            $guruMapelIds = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect();
            if ($guruMapelIds->isEmpty()) {
                return response()->json(['message' => 'Belum ada Guru Mapel'], 404);
            }

            $query->whereHas('kktps.atp', function ($atpQuery) use ($guruMapelIds) {
                $atpQuery->whereIn('ID_GURU_MAPEL', $guruMapelIds->all());
            });
            $scopeGuruMapel = GuruMapel::with(['mapel.tingkat'])->whereIn('ID_GURU_MAPEL', $guruMapelIds->all())->first();
        }

        if (!empty($validated['INTERVAL_NILAI'])) {
            $query->whereHas('kktps', function ($kktpQuery) use ($validated) {
                $kktpQuery->where('INTERVAL_NILAI', 'like', '%' . $validated['INTERVAL_NILAI'] . '%');
            });
        }

        if (!empty($validated['keyword'])) {
            $keyword = trim((string) $validated['keyword']);
            $query->where(function ($nested) use ($keyword) {
                $nested->where('JUDUL_MODUL', 'like', '%' . $keyword . '%')
                    ->orWhere('KEGIATAN_AWAL', 'like', '%' . $keyword . '%');
            });
        }

        $rows = $query->orderBy('ID_MODUL_AJAR', 'asc')->get();

        if ($rows->isEmpty()) {
            return response()->json(['message' => 'Data Modul Ajar tidak tersedia untuk diunduh.'], 404);
        }

        $firstKktp = $rows->first()?->kktp;
        $mapel = $firstKktp?->atp?->guru?->mapel?->NAMA_MAPEL ?? 'Mapel';
        $kelas = $firstKktp?->atp?->guru?->mapel?->tingkat?->NAMA_TINGKATAN
            ?? $firstKktp?->atp?->guru?->mapel?->tingkat?->NAMA_TINGKAT
            ?? ($scopeGuruMapel?->mapel?->tingkat?->NAMA_TINGKATAN ?? 'Kelas');
        $ta = RefTa::query()->where('IS_CURRENT', 1)->value('TA') ?? date('Y') . '-' . (date('Y') + 1);

        $filename = sprintf(
            'MODUL_AJAR_%s_%s_%s.pdf',
            $this->sanitizeFilenamePart($mapel),
            $this->sanitizeFilenamePart($kelas),
            $this->sanitizeFilenamePart($ta)
        );

        return (new ModulAjarPdf($rows))->download($filename);
    }

    private function sanitizeFilenamePart(?string $value): string
    {
        $safe = preg_replace('/[^A-Za-z0-9]+/', '_', (string) ($value ?? ''));
        $safe = trim((string) $safe, '_');
        return $safe !== '' ? $safe : 'Unknown';
    }

    private function normalizeKktpIds($value): array
    {
        return collect(is_array($value) ? $value : [$value])
            ->map(fn($item) => (int) $item)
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
            $query->whereHas('tahunAjaran', fn($refTaQuery) => $refTaQuery->where('SEMESTER', $semester));
        }
    }
}
