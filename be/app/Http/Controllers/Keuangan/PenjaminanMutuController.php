<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Requests\Keuangan\StoreRefPmRequest;
use App\Http\Requests\Keuangan\UpdateRefPmRequest;
use App\Http\Resources\Keuangan\RefPmResource;
use App\Http\Resources\Keuangan\RefPmTreeResource;
use App\Models\Keuangan\RefPm;
use App\Models\Keuangan\TrPm;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

class PenjaminanMutuController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $this->getPerPage($request);
        $query = RefPm::select('ref_pm.*')
            ->leftJoin('ref_pm as parent_pm', 'ref_pm.REF_ID_REF_PM', '=', 'parent_pm.ID_REF_PM')
            ->with('parent');

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');

            $sortMap = [
                'id' => 'ref_pm.ID_REF_PM',
                'parent' => 'parent_pm.NAMA_PM',
                'nama' => 'ref_pm.NAMA_PM',
                'deskripsi' => 'ref_pm.DESKRIPSI_PM',
            ];

            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            }
        } else {
            $query->orderBy('ID_REF_PM', 'desc');
        }

        if ($request->filled('search')) {
            $search = '%' . $request->search . '%';
            $query->where(function ($q) use ($search) {
                $q->where('NAMA_PM', 'like', $search)
                  ->orWhere('DESKRIPSI_PM', 'like', $search);
            });
        }

        if ($request->filled('nama_pm')) {
            $query->where('NAMA_PM', 'like', '%' . $request->nama_pm . '%');
        }

        if ($request->filled('deskripsi')) {
            $query->where('DESKRIPSI_PM', 'like', '%' . $request->deskripsi . '%');
        }

        if ($request->filled('parent_id')) {
            $query->where('REF_ID_REF_PM', $request->parent_id);
        }

        $data = $query->paginate($perPage);
        $data->getCollection()->transform(fn ($item) => $this->appendUsage($item));

        return $this->paginated(RefPmResource::collection($data)->resolve(), $data);
    }

    public function tree(Request $request)
    {
        $paginator = $this->getTreeRootPaginator($request);
        $roots = $this->hydrateTreeCollection($paginator->getCollection());
        $paginator->setCollection($roots);

        return $this->paginated(RefPmTreeResource::collection($roots)->resolve(), $paginator);
    }

    public function show($id)
    {
        $refPm = RefPm::with('parent')->find($id);

        if (!$refPm) {
            return $this->error('Referensi PM tidak ditemukan.', 404);
        }

        $refPm->has_usage = $refPm->hasUsage();

        return $this->success(new RefPmResource($refPm));
    }

    public function store(StoreRefPmRequest $request)
    {
        $validated = $request->validated();

        $refPm = RefPm::create($validated);
        $refPm->load('parent');
        $refPm->has_usage = false;

        return $this->created(new RefPmResource($refPm), 'Referensi PM berhasil ditambahkan.');
    }

    public function update(UpdateRefPmRequest $request, $id)
    {
        $refPm = RefPm::find($id);

        if (!$refPm) {
            return $this->error('Referensi PM tidak ditemukan.', 404);
        }

        $refPm->update($request->validated());
        $refPm->refresh();
        $refPm->load('parent');
        $refPm->has_usage = $refPm->hasUsage();

        return $this->success(new RefPmResource($refPm), 'Referensi PM berhasil diubah.');
    }

    public function destroy($id)
    {
        $refPm = RefPm::with('children')->find($id);

        if (!$refPm) {
            return $this->error('Referensi PM tidak ditemukan.', 404);
        }

        if ($refPm->children()->exists()) {
            return $this->error('Referensi PM tidak dapat dihapus karena masih memiliki sub-referensi.', 403);
        }

        if ($refPm->hasUsage()) {
            return $this->error('Referensi PM tidak dapat dihapus karena sudah dipakai pada RKT/evaluasi.', 403);
        }

        $refPm->delete();

        return $this->success(null, 'Referensi PM berhasil dihapus.');
    }

    /**
     * Get Ref PM options that haven't been filled for a given program kerja.
     * Excludes Ref PMs already used in evaluations (TrPm) for the specified program kerja.
     */
    public function availableForEvaluasi(Request $request, $idProgramKerja)
    {
        $progker = \App\Models\Keuangan\MstProgramKerja::find($idProgramKerja);

        if (!$progker) {
            return $this->error('Program kerja tidak ditemukan.', 404);
        }

        // Get IDs of Ref PMs already used for this program kerja
        $usedRefPmIds = TrPm::where('ID_PROGRAM_KERJA', $idProgramKerja)
            ->whereNotNull('ID_REF_PM')
            ->pluck('ID_REF_PM')
            ->toArray();

        $query = RefPm::with('parent')
            ->orderBy('ID_REF_PM', 'asc');

        // Exclude already used Ref PMs
        if (!empty($usedRefPmIds)) {
            $query->whereNotIn('ID_REF_PM', $usedRefPmIds);
        }

        if ($request->filled('search')) {
            $search = '%' . $request->search . '%';
            $query->where(function ($q) use ($search) {
                $q->where('NAMA_PM', 'like', $search)
                    ->orWhere('DESKRIPSI_PM', 'like', $search);
            });
        }

        $data = $query->get();

        return $this->success(RefPmResource::collection($data));
    }

    private function appendUsage(RefPm $refPm): RefPm
    {
        $refPm->has_usage = $refPm->hasUsage();

        return $refPm;
    }

    protected function getTreeRootPaginator(Request $request): LengthAwarePaginator
    {
        $sortDir = strtolower($request->input('sort_dir', 'asc')) === 'desc' ? 'desc' : 'asc';

        return RefPm::query()
            ->select('ref_pm.*')
            ->whereNull('REF_ID_REF_PM')
            ->orderBy('ID_REF_PM', $sortDir)
            ->paginate($this->getPerPage($request, 10, 25));
    }

    protected function hydrateTreeCollection(Collection $roots): Collection
    {
        $allNodes = RefPm::query()
            ->select('ref_pm.*')
            ->orderBy('REF_ID_REF_PM')
            ->orderBy('ID_REF_PM')
            ->get()
            ->keyBy('ID_REF_PM');

        $rootIds = $roots->pluck('ID_REF_PM')->map(fn ($id) => (int) $id)->all();
        $treeNodeIds = [];

        foreach ($rootIds as $rootId) {
            $this->collectDescendantIds($rootId, $allNodes, $treeNodeIds);
        }

        $usageMap = TrPm::query()
            ->selectRaw('ID_REF_PM, COUNT(*) as total')
            ->whereIn('ID_REF_PM', $treeNodeIds)
            ->groupBy('ID_REF_PM')
            ->pluck('total', 'ID_REF_PM');

        return collect($rootIds)
            ->map(fn (int $rootId) => $this->buildTreeNode($rootId, $allNodes, $usageMap))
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
            ->filter(fn (RefPm $candidate) => (int) $candidate->REF_ID_REF_PM === $rootId)
            ->sortBy('ID_REF_PM');

        foreach ($children as $child) {
            $this->collectDescendantIds((int) $child->ID_REF_PM, $allNodes, $collected);
        }
    }

    protected function buildTreeNode(int $nodeId, Collection $allNodes, $usageMap, array &$visited = []): ?RefPm
    {
        if (in_array($nodeId, $visited, true)) {
            return null;
        }

        $node = $allNodes->get($nodeId);

        if (! $node) {
            return null;
        }

        $visited[] = $nodeId;
        $node->has_usage = ((int) ($usageMap[(int) $node->ID_REF_PM] ?? 0)) > 0;

        $parent = $node->REF_ID_REF_PM ? $allNodes->get((int) $node->REF_ID_REF_PM) : null;
        $node->setRelation('parent', $parent);

        $children = $allNodes
            ->filter(fn (RefPm $candidate) => (int) $candidate->REF_ID_REF_PM === $nodeId)
            ->sortBy('ID_REF_PM')
            ->map(fn (RefPm $child) => $this->buildTreeNode((int) $child->ID_REF_PM, $allNodes, $usageMap, $visited))
            ->filter()
            ->values();

        $node->setRelation('treeChildren', $children);
        $node->has_children = $children->isNotEmpty();

        return $node;
    }
}
