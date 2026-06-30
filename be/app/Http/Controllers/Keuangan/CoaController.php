<?php

namespace App\Http\Controllers\Keuangan;

use App\Exports\Keuangan\CoaExport;
use App\Http\Requests\Keuangan\StoreCoaRequest;
use App\Http\Requests\Keuangan\UpdateCoaRequest;
use App\Http\Resources\Keuangan\CoaResource;
use App\Http\Resources\Keuangan\CoaTreeResource;
use App\Models\Keuangan\DtlFpd;
use App\Models\Keuangan\DtlProgramKerja;
use App\Models\Keuangan\FpdAnggaran;
use App\Models\Keuangan\MstCoa;
use App\Models\Keuangan\TrPm;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Maatwebsite\Excel\Facades\Excel;

class CoaController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $this->getPerPage($request);
        $coaList = $this->buildFilteredQuery($request)->paginate($perPage);
        $coaList->setCollection($this->applyUsageMapToCollection($coaList->getCollection()));

        return $this->paginated(CoaResource::collection($coaList)->resolve(), $coaList);
    }

    public function tree(Request $request)
    {
        $paginator = $this->getTreeRootPaginator($request);
        $roots = $this->hydrateTreeCollection($paginator->getCollection());
        $paginator->setCollection($roots);

        return $this->paginated(CoaTreeResource::collection($roots)->resolve(), $paginator);
    }

    public function export(Request $request)
    {
        $data = $this->getExportData($request);

        return $this->success(CoaResource::collection($data));
    }

    public function exportExcel(Request $request)
    {
        return Excel::download(
            new CoaExport($this->getExportData($request)),
            'export_coa_' . date('Ymd_His') . '.xlsx'
        );
    }

    public function exportPdf(Request $request)
    {
        $pdf = Pdf::loadView('exports.coa_pdf', [
            'coaList' => $this->getExportData($request),
        ])->setPaper('a4', 'landscape');

        return $pdf->download('export_coa_' . date('Ymd_His') . '.pdf');
    }

    public function store(StoreCoaRequest $request)
    {
        $validated = $request->validated();

        try {
            $coa = DB::transaction(function () use ($validated) {
                $parent = null;

                if (!empty($validated['MST_ID_MASTER_COA'])) {
                    $parent = MstCoa::active()->lockForUpdate()->find($validated['MST_ID_MASTER_COA']);
                    MstCoa::active()
                        ->where('MST_ID_MASTER_COA', $parent->ID_MASTER_COA)
                        ->lockForUpdate()
                        ->get();
                } else {
                    MstCoa::active()
                        ->whereNull('MST_ID_MASTER_COA')
                        ->lockForUpdate()
                        ->get();
                }

                $coa = new MstCoa([
                    'MST_ID_MASTER_COA' => $validated['MST_ID_MASTER_COA'] ?? null,
                    'DESKRIPSI_COA' => $validated['DESKRIPSI_COA'],
                    'IS_DELETE' => 0,
                ]);

                $coa->KODE_COA = MstCoa::generateNextCode($parent);
                $coa->save();

                return $coa;
            });
        } catch (RuntimeException $e) {
            return $this->error('Gagal menghasilkan kode COA. Periksa struktur parent COA.', 422);
        }

        return $this->created(new CoaResource($coa->load('parent')), 'COA berhasil ditambahkan.');
    }

    public function show($id)
    {
        $coa = MstCoa::with('parent')->active()->find($id);

        if (!$coa) {
            return $this->error('COA tidak ditemukan.', 404);
        }

        $coa->has_usage = $coa->hasUsage();

        return $this->success(new CoaResource($coa));
    }

    public function update(UpdateCoaRequest $request, $id)
    {
        $coa = MstCoa::active()->find($id);

        if (!$coa) {
            return $this->error('COA tidak ditemukan.', 404);
        }

        $validated = $request->validated();

        try {
            DB::transaction(function () use ($coa, $validated) {
                $newParentId = $validated['MST_ID_MASTER_COA'] ?? $coa->MST_ID_MASTER_COA;
                $parentChanged = array_key_exists('MST_ID_MASTER_COA', $validated)
                    && $newParentId !== $coa->MST_ID_MASTER_COA;

                if ($parentChanged) {
                    $newParent = null;

                    if ($newParentId !== null) {
                        $newParent = MstCoa::active()->lockForUpdate()->find($newParentId);
                        MstCoa::active()
                            ->where('MST_ID_MASTER_COA', $newParent->ID_MASTER_COA)
                            ->lockForUpdate()
                            ->get();
                    } else {
                        MstCoa::active()
                            ->whereNull('MST_ID_MASTER_COA')
                            ->lockForUpdate()
                            ->get();
                    }

                    $coa->MST_ID_MASTER_COA = $newParentId;
                    $coa->KODE_COA = MstCoa::generateNextCode($newParent);
                }

                if (array_key_exists('DESKRIPSI_COA', $validated)) {
                    $coa->DESKRIPSI_COA = $validated['DESKRIPSI_COA'];
                }

                $coa->save();

                if ($parentChanged) {
                    $coa->regenerateSubtreeCodes();
                }
            });
        } catch (RuntimeException $e) {
            return $this->error('Gagal menghasilkan kode COA. Periksa struktur parent COA.', 422);
        }

        $coa->refresh();
        $coa->load('parent');
        $coa->has_usage = $coa->hasUsage();

        return $this->success(new CoaResource($coa), 'COA berhasil diubah.');
    }

    public function destroy($id)
    {
        $coa = MstCoa::with('children')->active()->find($id);

        if (!$coa) {
            return $this->error('COA tidak ditemukan.', 404);
        }

        if ($coa->children()->active()->exists()) {
            return $this->error('COA tidak dapat dihapus karena masih memiliki child COA aktif.', 403);
        }

        if ($coa->hasUsage()) {
            return $this->error('COA tidak dapat dihapus karena sudah dipakai pada RKA atau transaksi.', 403);
        }

        $coa->update(['IS_DELETE' => 1]);

        return $this->success(null, 'COA berhasil dihapus.');
    }

    private function buildFilteredQuery(Request $request): Builder
    {
        $query = MstCoa::select('mst_coa.*')
            ->leftJoin('mst_coa as parent_coa', 'mst_coa.MST_ID_MASTER_COA', '=', 'parent_coa.ID_MASTER_COA')
            ->with('parent')->active();

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');

            $sortMap = [
                'id' => 'mst_coa.ID_MASTER_COA',
                'kode' => 'mst_coa.KODE_COA',
                'deskripsi' => 'mst_coa.DESKRIPSI_COA',
                'parent' => 'parent_coa.DESKRIPSI_COA',
            ];

            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            } else {
                $query->orderBy('KODE_COA');
            }
        } else {
            $query->orderBy('KODE_COA');
        }
        $namaAkun = $request->input('nama', $request->input('deskripsi'));

        if ($request->filled('search')) {
            $search = '%' . $request->search . '%';
            $query->where(function ($q) use ($search) {
                $q->where('KODE_COA', 'like', $search)
                  ->orWhere('DESKRIPSI_COA', 'like', $search);
            });
        }

        if ($request->filled('kode')) {
            $query->where('KODE_COA', 'like', '%' . $request->kode . '%');
        }

        if (filled($namaAkun)) {
            $query->where('DESKRIPSI_COA', 'like', '%' . $namaAkun . '%');
        }

        if ($request->filled('parent_id')) {
            $query->where('MST_ID_MASTER_COA', $request->parent_id);
        }

        return $query;
    }

    protected function getTreeRootPaginator(Request $request): LengthAwarePaginator
    {
        $perPage = $this->getPerPage($request, 10, 25);
        $sortDir = strtolower($request->input('sort_dir', 'asc')) === 'desc' ? 'desc' : 'asc';

        if ($request->filled('search')) {
            // Search: find matching nodes, trace to their root ancestors
            $search = '%' . $request->search . '%';
            $matchingNodes = MstCoa::query()
                ->select('mst_coa.*')
                ->active()
                ->where(function ($q) use ($search) {
                    $q->where('KODE_COA', 'like', $search)
                      ->orWhere('DESKRIPSI_COA', 'like', $search);
                })
                ->get();

            // Trace each matching node up to its root
            $allNodes = MstCoa::query()->active()->get()->keyBy('ID_MASTER_COA');
            $rootIds = collect();

            foreach ($matchingNodes as $node) {
                $current = $node;
                while ($current->MST_ID_MASTER_COA !== null) {
                    $parent = $allNodes->get($current->MST_ID_MASTER_COA);
                    if (!$parent) break;
                    $current = $parent;
                }
                $rootIds->push((int) $current->ID_MASTER_COA);
            }

            $rootIds = $rootIds->unique()->values();
            $allRoots = $allNodes->filter(fn ($coa) => $rootIds->contains((int) $coa->ID_MASTER_COA))->values();
        } else {
            $allRoots = MstCoa::query()
                ->select('mst_coa.*')
                ->whereNull('MST_ID_MASTER_COA')
                ->active()
                ->get();
        }

        $sortedRoots = $this->sortCoasNaturally($allRoots, $sortDir)->values();
        $page = LengthAwarePaginator::resolveCurrentPage();
        $items = $sortedRoots->forPage($page, $perPage)->values();

        return new LengthAwarePaginator(
            $items,
            $sortedRoots->count(),
            $perPage,
            $page,
            ['path' => LengthAwarePaginator::resolveCurrentPath(), 'query' => $request->query()]
        );
    }

    protected function applyUsageMapToCollection(Collection $coas): Collection
    {
        $coaIds = $coas->pluck('ID_MASTER_COA')
            ->map(fn ($id) => (int) $id)
            ->all();

        $usageMap = $this->getUsageMapForCoaIds($coaIds);

        return $coas->map(function (MstCoa $coa) use ($usageMap) {
            $coa->has_usage = $usageMap[(int) $coa->ID_MASTER_COA] ?? false;

            return $coa;
        });
    }

    protected function hydrateTreeCollection(Collection $roots): Collection
    {
        $allNodes = $this->getActiveCoaNodes()->keyBy('ID_MASTER_COA');
        $rootIds = $roots->pluck('ID_MASTER_COA')->map(fn ($id) => (int) $id)->all();
        $treeRootIds = [];

        foreach ($rootIds as $rootId) {
            $this->collectDescendantIds($rootId, $allNodes, $treeRootIds);
        }

        $usageMap = $this->getUsageMapForCoaIds($treeRootIds);

        return collect($rootIds)
            ->map(fn (int $rootId) => $this->buildTreeNode($rootId, $allNodes, $usageMap))
            ->filter();
    }

    protected function getActiveCoaNodes(): Collection
    {
        return MstCoa::query()
            ->select('mst_coa.*')
            ->active()
            ->orderBy('KODE_COA')
            ->get();
    }

    protected function getUsageMapForCoaIds(array $coaIds): array
    {
        if (empty($coaIds)) {
            return [];
        }

        $programKerjasByCoa = MstCoa::query()
            ->select('mst_program_kerja.ID_MASTER_COA', 'mst_program_kerja.ID_PROGRAM_KERJA')
            ->join('mst_program_kerja', 'mst_program_kerja.ID_MASTER_COA', '=', 'mst_coa.ID_MASTER_COA')
            ->whereIn('mst_coa.ID_MASTER_COA', $coaIds)
            ->where(function ($query) {
                $query->whereNull('mst_program_kerja.IS_DELETE')->orWhere('mst_program_kerja.IS_DELETE', 0);
            })
            ->get()
            ->groupBy('ID_MASTER_COA');

        if ($programKerjasByCoa->isEmpty()) {
            return array_fill_keys($coaIds, false);
        }

        $programKerjaIds = $programKerjasByCoa
            ->flatten(1)
            ->pluck('ID_PROGRAM_KERJA')
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values();

        $detailProgramKerjaIds = DtlProgramKerja::query()
            ->whereIn('ID_PROGRAM_KERJA', $programKerjaIds)
            ->pluck('ID_DT_PROGKER');

        $usedProgramKerjaIds = collect()
            ->merge(FpdAnggaran::query()->whereIn('ID_PROGRAM_KERJA', $programKerjaIds)->pluck('ID_PROGRAM_KERJA'))
            ->merge(TrPm::query()->whereIn('ID_PROGRAM_KERJA', $programKerjaIds)->pluck('ID_PROGRAM_KERJA'))
            ->map(fn ($id) => (int) $id)
            ->unique();

        if ($detailProgramKerjaIds->isNotEmpty()) {
            $detailToProgramKerja = DtlProgramKerja::query()
                ->whereIn('ID_DT_PROGKER', $detailProgramKerjaIds)
                ->pluck('ID_PROGRAM_KERJA', 'ID_DT_PROGKER');

            $usedDetailProgramKerjaIds = DtlFpd::query()
                ->whereIn('ID_DT_PROGKER', $detailProgramKerjaIds)
                ->pluck('ID_DT_PROGKER')
                ->map(fn ($id) => (int) $detailToProgramKerja[$id])
                ->unique();

            $usedProgramKerjaIds = $usedProgramKerjaIds->merge($usedDetailProgramKerjaIds)->unique();
        }

        $usageMap = [];

        foreach ($coaIds as $coaId) {
            $progkerIds = $programKerjasByCoa->get($coaId, collect())
                ->pluck('ID_PROGRAM_KERJA')
                ->map(fn ($id) => (int) $id);

            $usageMap[$coaId] = $progkerIds->isNotEmpty()
                && $progkerIds->intersect($usedProgramKerjaIds)->isNotEmpty();
        }

        return $usageMap;
    }

    protected function collectDescendantIds(int $rootId, Collection $allNodes, array &$collected): void
    {
        if (in_array($rootId, $collected, true)) {
            return;
        }

        $node = $allNodes->get($rootId);

        if (!$node) {
            return;
        }

        $collected[] = $rootId;

        $children = $this->sortCoasNaturally(
            $allNodes->filter(fn (MstCoa $candidate) => (int) $candidate->MST_ID_MASTER_COA === $rootId)
        );

        foreach ($children as $child) {
            $this->collectDescendantIds((int) $child->ID_MASTER_COA, $allNodes, $collected);
        }
    }

    protected function buildTreeNode(int $nodeId, Collection $allNodes, array $usageMap, array &$visited = []): ?MstCoa
    {
        if (in_array($nodeId, $visited, true)) {
            return null;
        }

        $node = $allNodes->get($nodeId);

        if (!$node) {
            return null;
        }

        $visited[] = $nodeId;
        $node->has_usage = $usageMap[$nodeId] ?? false;

        $parent = $node->MST_ID_MASTER_COA ? $allNodes->get((int) $node->MST_ID_MASTER_COA) : null;
        $node->setRelation('parent', $parent);

        $children = $this->sortCoasNaturally(
            $allNodes->filter(fn (MstCoa $candidate) => (int) $candidate->MST_ID_MASTER_COA === $nodeId)
        )
            ->map(fn (MstCoa $child) => $this->buildTreeNode((int) $child->ID_MASTER_COA, $allNodes, $usageMap, $visited))
            ->filter()
            ->values();

        $node->setRelation('treeChildren', $children);

        return $node;
    }

    protected function sortCoasNaturally(Collection $coas, string $direction = 'asc'): Collection
    {
        $sorted = $coas->sort(function (MstCoa $left, MstCoa $right) {
            return $this->compareCoaCodes((string) $left->KODE_COA, (string) $right->KODE_COA);
        })->values();

        return $direction === 'desc' ? $sorted->reverse()->values() : $sorted;
    }

    protected function compareCoaCodes(string $left, string $right): int
    {
        $leftSegments = explode('.', strtoupper($left));
        $rightSegments = explode('.', strtoupper($right));
        $maxSegments = max(count($leftSegments), count($rightSegments));

        for ($index = 0; $index < $maxSegments; $index++) {
            $leftSegment = $leftSegments[$index] ?? null;
            $rightSegment = $rightSegments[$index] ?? null;

            if ($leftSegment === null) {
                return -1;
            }

            if ($rightSegment === null) {
                return 1;
            }

            $comparison = $this->compareCoaCodeSegment($leftSegment, $rightSegment, $index === 0);

            if ($comparison !== 0) {
                return $comparison;
            }
        }

        return 0;
    }

    protected function compareCoaCodeSegment(string $leftSegment, string $rightSegment, bool $allowRoman): int
    {
        if ($allowRoman && $this->isRomanSegment($leftSegment) && $this->isRomanSegment($rightSegment)) {
            return $this->romanToInt($leftSegment) <=> $this->romanToInt($rightSegment);
        }

        if (ctype_digit($leftSegment) && ctype_digit($rightSegment)) {
            return (int) $leftSegment <=> (int) $rightSegment;
        }

        return strnatcmp($leftSegment, $rightSegment);
    }

    protected function isRomanSegment(string $segment): bool
    {
        return $segment !== '' && preg_match('/^[IVXLCDM]+$/', $segment) === 1;
    }

    protected function romanToInt(string $roman): int
    {
        $map = ['I' => 1, 'V' => 5, 'X' => 10, 'L' => 50, 'C' => 100, 'D' => 500, 'M' => 1000];
        $result = 0;
        $previous = 0;

        foreach (array_reverse(str_split($roman)) as $char) {
            $value = $map[$char] ?? 0;

            if ($value < $previous) {
                $result -= $value;
            } else {
                $result += $value;
                $previous = $value;
            }
        }

        return $result;
    }

    private function getExportData(Request $request)
    {
        return $this->buildFilteredQuery($request)
            ->get()
            ->map(fn ($coa) => $this->appendUsage($coa));
    }

    private function appendUsage(MstCoa $coa): MstCoa
    {
        $coa->has_usage = $coa->hasUsage();

        return $coa;
    }
}
