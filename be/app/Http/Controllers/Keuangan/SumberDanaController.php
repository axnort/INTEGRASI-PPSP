<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Requests\Keuangan\StoreSumberDanaRequest;
use App\Http\Requests\Keuangan\UpdateSumberDanaRequest;
use App\Http\Resources\Keuangan\SumberDanaResource;
use App\Http\Resources\Keuangan\SumberDanaTreeResource;
use App\Models\Keuangan\DtlProgramKerja;
use App\Models\Keuangan\RefSumberDana;
use App\Models\Keuangan\TrPenerimaan;
use App\Models\Keuangan\TrPm;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

class SumberDanaController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $this->getPerPage($request);
        $sumberDanaList = $this->buildFilteredQuery($request)->paginate($perPage);
        $sumberDanaList->setCollection($this->attachKodeSumberDanaToCollection($sumberDanaList->getCollection()));
        $sumberDanaList->getCollection()->transform(fn ($sumberDana) => $this->appendFlags($sumberDana));

        return $this->paginated(SumberDanaResource::collection($sumberDanaList)->resolve(), $sumberDanaList);
    }

    public function tree(Request $request)
    {
        $paginator = $this->getTreeRootPaginator($request);
        $roots = $this->hydrateTreeCollection($paginator->getCollection());
        $paginator->setCollection($roots);

        return $this->paginated(SumberDanaTreeResource::collection($roots)->resolve(), $paginator);
    }

    public function store(StoreSumberDanaRequest $request)
    {
        $validated = $request->validated();

        $sumberDana = RefSumberDana::create([
            'REF_ID_REF_DANA' => $validated['REF_ID_REF_DANA'] ?? null,
            'DESKRIPSI_SUMBER_DANA' => $validated['DESKRIPSI_SUMBER_DANA'] ?? null,
        ]);

        $sumberDana->load('parent.parent');
        $this->attachKodeSumberDanaToItem($sumberDana);

        return $this->created(new SumberDanaResource($this->appendFlags($sumberDana)), 'Sumber dana berhasil ditambahkan.');
    }

    public function show($id)
    {
        $sumberDana = RefSumberDana::with('parent.parent')->find($id);

        if (!$sumberDana) {
            return $this->error('Sumber dana tidak ditemukan.', 404);
        }

        $this->attachKodeSumberDanaToItem($sumberDana);

        return $this->success(new SumberDanaResource($this->appendFlags($sumberDana)));
    }

    public function update(UpdateSumberDanaRequest $request, $id)
    {
        $sumberDana = RefSumberDana::find($id);

        if (!$sumberDana) {
            return $this->error('Sumber dana tidak ditemukan.', 404);
        }

        $validated = $request->validated();

        $sumberDana->update([
            'REF_ID_REF_DANA' => $validated['REF_ID_REF_DANA'] ?? $sumberDana->REF_ID_REF_DANA,
            'DESKRIPSI_SUMBER_DANA' => $validated['DESKRIPSI_SUMBER_DANA'] ?? $sumberDana->DESKRIPSI_SUMBER_DANA,
        ]);
        $sumberDana->refresh();
        $sumberDana->load('parent.parent');
        $this->attachKodeSumberDanaToItem($sumberDana);

        return $this->success(new SumberDanaResource($this->appendFlags($sumberDana)), 'Sumber dana berhasil diubah.');
    }

    public function destroy($id)
    {
        $sumberDana = RefSumberDana::with('children')->find($id);

        if (!$sumberDana) {
            return $this->error('Sumber dana tidak ditemukan.', 404);
        }

        if ($sumberDana->children()->exists()) {
            return $this->error('Sumber dana tidak dapat dihapus karena masih memiliki child sumber dana.', 403);
        }

        if ($sumberDana->hasUsage()) {
            return $this->error('Sumber dana tidak dapat dihapus karena sudah dipakai pada RKA, pembukuan kas, atau laporan.', 403);
        }

        $sumberDana->delete();

        return $this->success(null, 'Sumber dana berhasil dihapus.');
    }

    private function buildFilteredQuery(Request $request): Builder
    {
        $query = RefSumberDana::select('ref_sumber_dana.*')
            ->leftJoin('ref_sumber_dana as parent_dana', 'ref_sumber_dana.REF_ID_REF_DANA', '=', 'parent_dana.ID_REF_DANA')
            ->with(['parent', 'trPenerimaans']);

        if ($request->filled('id')) {
            $query->where('ID_REF_DANA', $request->id);
        }

        if ($request->filled('parent_id')) {
            $query->where('REF_ID_REF_DANA', $request->parent_id);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('ID_REF_DANA', 'like', '%' . $search . '%')
                  ->orWhere('DESKRIPSI_SUMBER_DANA', 'like', '%' . $search . '%')
                  ->orWhere('REF_ID_REF_DANA', 'like', '%' . $search . '%');
            });
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');
            $sortMap = [
                'id_ref_dana' => 'ref_sumber_dana.ID_REF_DANA',
                'parent' => 'parent_dana.DESKRIPSI_SUMBER_DANA',
                'deskripsi' => 'ref_sumber_dana.DESKRIPSI_SUMBER_DANA',
            ];

            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            }
        } else {
            $query->orderBy('ID_REF_DANA');
        }

        return $query;
    }

    private function appendFlags(RefSumberDana $sumberDana): RefSumberDana
    {
        $sumberDana->has_usage = $sumberDana->hasUsage();
        $sumberDana->has_children = $sumberDana->children()->exists();

        return $sumberDana;
    }

    protected function getTreeRootPaginator(Request $request): LengthAwarePaginator
    {
        $sortDir = strtolower($request->input('sort_dir', 'asc')) === 'desc' ? 'desc' : 'asc';

        return RefSumberDana::query()
            ->select('ref_sumber_dana.*')
            ->whereNull('REF_ID_REF_DANA')
            ->orderBy('ID_REF_DANA', $sortDir)
            ->paginate($this->getPerPage($request, 10, 25));
    }

    protected function hydrateTreeCollection(Collection $roots): Collection
    {
        $allNodes = $this->getAllSumberDanaNodes()->keyBy('ID_REF_DANA');
        $rootIds = $roots->pluck('ID_REF_DANA')->map(fn ($id) => (int) $id)->all();
        $treeNodeIds = [];

        foreach ($rootIds as $rootId) {
            $this->collectDescendantIds($rootId, $allNodes, $treeNodeIds);
        }

        $usageMap = $this->getUsageMapForSumberDanaIds($treeNodeIds);

        $treeRoots = collect($rootIds)
            ->map(fn (int $rootId) => $this->buildTreeNode($rootId, $allNodes, $usageMap))
            ->filter()
            ->values();

        $this->attachKodeSumberDanaToCollection($this->flattenTreeNodes($treeRoots));

        return $treeRoots;
    }

    protected function getAllSumberDanaNodes(): Collection
    {
        return RefSumberDana::query()
            ->select('ref_sumber_dana.*')
            ->orderBy('REF_ID_REF_DANA')
            ->orderBy('ID_REF_DANA')
            ->get();
    }

    protected function getUsageMapForSumberDanaIds(array $sumberDanaIds): array
    {
        if (empty($sumberDanaIds)) {
            return [];
        }

        $detailProgramKerjas = DtlProgramKerja::query()
            ->whereIn('ID_REF_DANA', $sumberDanaIds)
            ->get(['ID_REF_DANA', 'ID_PROGRAM_KERJA']);

        $usageMap = array_fill_keys($sumberDanaIds, false);

        foreach ($detailProgramKerjas->pluck('ID_REF_DANA')->map(fn ($id) => (int) $id)->unique() as $sumberDanaId) {
            $usageMap[$sumberDanaId] = true;
        }

        foreach (
            TrPenerimaan::query()
                ->whereIn('ID_REF_DANA', $sumberDanaIds)
                ->pluck('ID_REF_DANA')
                ->map(fn ($id) => (int) $id)
                ->unique() as $sumberDanaId
        ) {
            $usageMap[$sumberDanaId] = true;
        }

        $programKerjaToSumberDana = $detailProgramKerjas
            ->groupBy(fn ($detail) => (int) $detail->ID_PROGRAM_KERJA)
            ->map(fn ($details) => $details->pluck('ID_REF_DANA')->map(fn ($id) => (int) $id)->unique()->values());

        if ($programKerjaToSumberDana->isNotEmpty()) {
            foreach (
                TrPm::query()
                    ->whereIn('ID_PROGRAM_KERJA', $programKerjaToSumberDana->keys()->all())
                    ->pluck('ID_PROGRAM_KERJA')
                    ->map(fn ($id) => (int) $id)
                    ->unique() as $programKerjaId
            ) {
                foreach ($programKerjaToSumberDana->get($programKerjaId, collect()) as $sumberDanaId) {
                    $usageMap[(int) $sumberDanaId] = true;
                }
            }
        }

        return $usageMap;
    }

    protected function collectDescendantIds(int $rootId, Collection $allNodes, array &$collected): void
    {
        if (in_array($rootId, $collected, true)) {
            return;
        }

        $node = $allNodes->get($rootId);

        if (! $node) {
            return;
        }

        $collected[] = $rootId;

        $children = $allNodes
            ->filter(fn (RefSumberDana $candidate) => (int) $candidate->REF_ID_REF_DANA === $rootId)
            ->sortBy('ID_REF_DANA');

        foreach ($children as $child) {
            $this->collectDescendantIds((int) $child->ID_REF_DANA, $allNodes, $collected);
        }
    }

    protected function buildTreeNode(int $nodeId, Collection $allNodes, array $usageMap, array &$visited = []): ?RefSumberDana
    {
        if (in_array($nodeId, $visited, true)) {
            return null;
        }

        $node = $allNodes->get($nodeId);

        if (! $node) {
            return null;
        }

        $visited[] = $nodeId;
        $node->has_usage = $usageMap[$nodeId] ?? false;

        $parent = $node->REF_ID_REF_DANA ? $allNodes->get((int) $node->REF_ID_REF_DANA) : null;
        $node->setRelation('parent', $parent);

        $children = $allNodes
            ->filter(fn (RefSumberDana $candidate) => (int) $candidate->REF_ID_REF_DANA === $nodeId)
            ->sortBy('ID_REF_DANA')
            ->map(fn (RefSumberDana $child) => $this->buildTreeNode((int) $child->ID_REF_DANA, $allNodes, $usageMap, $visited))
            ->filter()
            ->values();

        $node->setRelation('treeChildren', $children);
        $node->has_children = $children->isNotEmpty();

        return $node;
    }

    protected function flattenTreeNodes(Collection $roots): Collection
    {
        return $roots->flatMap(function (RefSumberDana $node) {
            $children = $node->relationLoaded('treeChildren')
                ? $this->flattenTreeNodes($node->treeChildren)
                : collect();

            return collect([$node])->merge($children);
        })->values();
    }

    private function attachKodeSumberDanaToCollection(Collection $items): Collection
    {
        $orderMap = $this->buildSiblingOrderMap();
        $parentCache = [];

        return $items->map(function ($item) use ($orderMap, &$parentCache) {
            return $this->attachKodeSumberDanaToItem($item, $orderMap, $parentCache);
        });
    }

    private function attachKodeSumberDanaToItem(RefSumberDana $sumberDana, ?array $orderMap = null, array &$parentCache = []): RefSumberDana
    {
        $orderMap ??= $this->buildSiblingOrderMap();

        $sumberDana->KODE_SUMBER_DANA = $this->buildKodeSumberDana($sumberDana, $orderMap, $parentCache);

        if ($sumberDana->relationLoaded('parent') && $sumberDana->parent) {
            $sumberDana->parent->KODE_SUMBER_DANA = $this->buildKodeSumberDana($sumberDana->parent, $orderMap, $parentCache);
        }

        return $sumberDana;
    }

    private function buildKodeSumberDana(RefSumberDana $sumberDana, array $orderMap, array &$parentCache = []): string
    {
        $segments = [];
        $current = $sumberDana;

        while ($current) {
            $parentKey = $current->REF_ID_REF_DANA ?? 'root';
            $position = $orderMap[$parentKey][$current->ID_REF_DANA] ?? 1;
            $segments[] = (string) $position;

            $current = $this->resolveParentSumberDana($current, $parentCache);
        }

        return implode('.', array_reverse($segments));
    }

    private function buildSiblingOrderMap(): array
    {
        $items = RefSumberDana::query()
            ->orderBy('REF_ID_REF_DANA')
            ->orderBy('ID_REF_DANA')
            ->get(['ID_REF_DANA', 'REF_ID_REF_DANA']);

        $orderMap = [];

        foreach ($items->groupBy(fn ($item) => $item->REF_ID_REF_DANA ?? 'root') as $parentKey => $siblings) {
            foreach ($siblings->values() as $index => $sibling) {
                $orderMap[$parentKey][$sibling->ID_REF_DANA] = $index + 1;
            }
        }

        return $orderMap;
    }

    private function resolveParentSumberDana(RefSumberDana $sumberDana, array &$parentCache = []): ?RefSumberDana
    {
        if ($sumberDana->REF_ID_REF_DANA === null) {
            return null;
        }

        if ($sumberDana->relationLoaded('parent') && $sumberDana->parent) {
            $parentCache[$sumberDana->parent->ID_REF_DANA] = $sumberDana->parent;
            return $sumberDana->parent;
        }

        if (! array_key_exists($sumberDana->REF_ID_REF_DANA, $parentCache)) {
            $parentCache[$sumberDana->REF_ID_REF_DANA] = RefSumberDana::with('parent')->find($sumberDana->REF_ID_REF_DANA);
        }

        return $parentCache[$sumberDana->REF_ID_REF_DANA];
    }
}
