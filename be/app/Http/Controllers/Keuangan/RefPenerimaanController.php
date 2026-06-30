<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Requests\Keuangan\StoreRefPenerimaanRequest;
use App\Http\Requests\Keuangan\UpdateRefPenerimaanRequest;
use App\Http\Resources\Keuangan\RefPenerimaanResource;
use App\Http\Resources\Keuangan\RefPenerimaanTreeResource;
use App\Models\Keuangan\RefPenerimaan;
use App\Models\Keuangan\TrPenerimaan;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

class RefPenerimaanController extends Controller
{
    public function index(Request $request)
    {
        $query = RefPenerimaan::select('ref_penerimaan.*')
            ->leftJoin('ref_penerimaan as parent_penerimaan', 'ref_penerimaan.REF_ID_REF_PENERIMAAN', '=', 'parent_penerimaan.ID_REF_PENERIMAAN')
            ->with(['parent', 'children']);

        if ($request->filled('search')) {
            $query->where('DESKRIPSI_REF_PENERIMAAN', 'like', '%' . $request->search . '%');
        }

        if ($request->filled('parent_id')) {
            $query->where('REF_ID_REF_PENERIMAAN', $request->parent_id);
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');

            $sortMap = [
                'id' => 'ref_penerimaan.ID_REF_PENERIMAAN',
                'parent' => 'parent_penerimaan.DESKRIPSI_REF_PENERIMAAN',
                'deskripsi' => 'ref_penerimaan.DESKRIPSI_REF_PENERIMAAN',
            ];

            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            }
        } else {
            $query->orderBy('ID_REF_PENERIMAAN', 'desc');
        }

        $perPage = $this->getPerPage($request);
        $data = $query->paginate($perPage);

        return $this->paginated(RefPenerimaanResource::collection($data)->resolve(), $data);
    }

    public function tree(Request $request)
    {
        $paginator = $this->getTreeRootPaginator($request);
        $roots = $this->hydrateTreeCollection($paginator->getCollection());
        $paginator->setCollection($roots);

        return $this->paginated(RefPenerimaanTreeResource::collection($roots)->resolve(), $paginator);
    }

    public function store(StoreRefPenerimaanRequest $request)
    {
        $validated = $request->validated();

        $refPenerimaan = RefPenerimaan::create($validated);

        return $this->created(new RefPenerimaanResource($refPenerimaan->load(['parent', 'children'])), 'Referensi penerimaan berhasil ditambahkan.');
    }

    public function show($id)
    {
        $refPenerimaan = RefPenerimaan::with(['parent', 'children', 'transaksiPenerimaans'])->find($id);

        if (! $refPenerimaan) {
            return $this->error('Referensi penerimaan tidak ditemukan.', 404);
        }

        return $this->success(new RefPenerimaanResource($refPenerimaan));
    }

    public function update(UpdateRefPenerimaanRequest $request, $id)
    {
        $refPenerimaan = RefPenerimaan::find($id);

        if (! $refPenerimaan) {
            return $this->error('Referensi penerimaan tidak ditemukan.', 404);
        }

        $validated = $request->validated();

        $refPenerimaan->update($validated);
        $refPenerimaan->refresh();

        return $this->success(new RefPenerimaanResource($refPenerimaan->load(['parent', 'children'])), 'Referensi penerimaan berhasil diubah.');
    }

    public function destroy($id)
    {
        $refPenerimaan = RefPenerimaan::with(['children', 'transaksiPenerimaans'])->find($id);

        if (! $refPenerimaan) {
            return $this->error('Referensi penerimaan tidak ditemukan.', 404);
        }

        if ($refPenerimaan->transaksiPenerimaans()->count() > 0) {
            return $this->error('Referensi penerimaan tidak dapat dihapus karena sudah dipakai dalam transaksi penerimaan.', 403);
        }

        if ($refPenerimaan->children()->count() > 0) {
            return $this->error('Referensi penerimaan tidak dapat dihapus karena masih memiliki sub-referensi.', 403);
        }

        $refPenerimaan->delete();

        return $this->success(null, 'Referensi penerimaan berhasil dihapus.');
    }

    protected function getTreeRootPaginator(Request $request): LengthAwarePaginator
    {
        $sortDir = strtolower($request->input('sort_dir', 'asc')) === 'desc' ? 'desc' : 'asc';

        return RefPenerimaan::query()
            ->select('ref_penerimaan.*')
            ->whereNull('REF_ID_REF_PENERIMAAN')
            ->orderBy('ID_REF_PENERIMAAN', $sortDir)
            ->paginate($this->getPerPage($request, 10, 25));
    }

    protected function hydrateTreeCollection(Collection $roots): Collection
    {
        $allNodes = RefPenerimaan::query()
            ->select('ref_penerimaan.*')
            ->orderBy('REF_ID_REF_PENERIMAAN')
            ->orderBy('ID_REF_PENERIMAAN')
            ->get()
            ->keyBy('ID_REF_PENERIMAAN');

        $rootIds = $roots->pluck('ID_REF_PENERIMAAN')->map(fn ($id) => (int) $id)->all();
        $treeNodeIds = [];

        foreach ($rootIds as $rootId) {
            $this->collectDescendantIds($rootId, $allNodes, $treeNodeIds);
        }

        $transaksiCounts = TrPenerimaan::query()
            ->selectRaw('ID_REF_PENERIMAAN, COUNT(*) as total')
            ->whereIn('ID_REF_PENERIMAAN', $treeNodeIds)
            ->groupBy('ID_REF_PENERIMAAN')
            ->pluck('total', 'ID_REF_PENERIMAAN');

        return collect($rootIds)
            ->map(fn (int $rootId) => $this->buildTreeNode($rootId, $allNodes, $transaksiCounts))
            ->filter()
            ->values();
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
            ->filter(fn (RefPenerimaan $candidate) => (int) $candidate->REF_ID_REF_PENERIMAAN === $rootId)
            ->sortBy('ID_REF_PENERIMAAN');

        foreach ($children as $child) {
            $this->collectDescendantIds((int) $child->ID_REF_PENERIMAAN, $allNodes, $collected);
        }
    }

    protected function buildTreeNode(int $nodeId, Collection $allNodes, $transaksiCounts, array &$visited = []): ?RefPenerimaan
    {
        if (in_array($nodeId, $visited, true)) {
            return null;
        }

        $node = $allNodes->get($nodeId);

        if (! $node) {
            return null;
        }

        $visited[] = $nodeId;

        $parent = $node->REF_ID_REF_PENERIMAAN ? $allNodes->get((int) $node->REF_ID_REF_PENERIMAAN) : null;
        $node->setRelation('parent', $parent);

        $children = $allNodes
            ->filter(fn (RefPenerimaan $candidate) => (int) $candidate->REF_ID_REF_PENERIMAAN === $nodeId)
            ->sortBy('ID_REF_PENERIMAAN')
            ->map(fn (RefPenerimaan $child) => $this->buildTreeNode((int) $child->ID_REF_PENERIMAAN, $allNodes, $transaksiCounts, $visited))
            ->filter()
            ->values();

        $node->setRelation('treeChildren', $children);
        $node->children_count = $children->count();
        $node->transaksi_count = (int) ($transaksiCounts[(int) $node->ID_REF_PENERIMAAN] ?? 0);

        return $node;
    }
}
