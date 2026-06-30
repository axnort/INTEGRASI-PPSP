<?php

namespace App\Http\Controllers\Keuangan;

use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use App\Models\Keuangan\MstKegiatan;
use App\Models\Keuangan\MstProgramKerja;
use App\Http\Requests\Keuangan\StoreKegiatanRequest;
use App\Http\Requests\Keuangan\UpdateKegiatanRequest;
use App\Http\Resources\Keuangan\KegiatanResource;
use App\Exports\Keuangan\KegiatanExport;
use Barryvdh\DomPDF\Facade\Pdf;
use Maatwebsite\Excel\Facades\Excel;

class KegiatanController extends Controller
{
    public function search(Request $request)
    {
        return $this->index($request);
    }

    public function index(Request $request)
    {
        $query = MstKegiatan::query()
            ->select('mst_kegiatan.*')
            ->leftJoin('mst_kegiatan as parent_kegiatan', 'mst_kegiatan.MST_ID_KEGIATAN', '=', 'parent_kegiatan.ID_KEGIATAN')
            ->with([
                'parent',
                'children' => function ($q) {
                    $q->where(function ($sub) {
                        $sub->whereNull('mst_kegiatan.IS_DELETE')->orWhere('mst_kegiatan.IS_DELETE', 0);
                    })->with('parent');
                },
            ])
            ->whereNull('mst_kegiatan.MST_ID_KEGIATAN')
            ->where(function ($q) {
                $q->whereNull('mst_kegiatan.IS_DELETE')->orWhere('mst_kegiatan.IS_DELETE', 0);
            });

        if ($request->filled('tahun')) {
            $tahun = $request->tahun;
            $query->where(function ($q) use ($tahun) {
                $q->whereHas('programKerjas', function ($sub) use ($tahun) {
                    $sub->where('ID_TA_ANGGARAN', $tahun);
                })->orWhereHas('children.programKerjas', function ($sub) use ($tahun) {
                    $sub->where('ID_TA_ANGGARAN', $tahun);
                });
            });
        }

        if ($request->filled('search')) {
            $this->applySearchFilter($query, $request->search);
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');

            $sortMap = [
                'id' => 'mst_kegiatan.ID_KEGIATAN',
                'deskripsi' => 'mst_kegiatan.DESKRIPSI_KEGIATAN',
                'parent' => 'parent_kegiatan.DESKRIPSI_KEGIATAN',
            ];

            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            }
        } else {
            $query->orderBy('mst_kegiatan.ID_KEGIATAN');
        }

        $perPage = $this->getPerPage($request);
        $data = $query->paginate($perPage);
        $data->setCollection($this->attachKodeKegiatanToCollection($data->getCollection()));

        return $this->paginated(KegiatanResource::collection($data)->resolve(), $data);
    }

    public function store(StoreKegiatanRequest $request)
    {
        try {
            DB::beginTransaction();

            $kegiatan = MstKegiatan::create([
                'DESKRIPSI_KEGIATAN' => $request->validated()['DESKRIPSI_KEGIATAN'],
                'MST_ID_KEGIATAN'    => $request->validated()['MST_ID_KEGIATAN'] ?? null,
                'IS_DELETE'          => 0,
            ]);

            DB::commit();

            $kegiatan->load(['parent.parent', 'children.parent']);
            $this->attachKodeKegiatanToItem($kegiatan);

            return $this->created(new KegiatanResource($kegiatan), 'Kegiatan berhasil ditambahkan.');

        } catch (\Exception $e) {
            DB::rollBack();

            return $this->error('Gagal menyimpan data.', 500);
        }
    }

    public function show($id)
    {
        $kegiatan = MstKegiatan::with(['parent.parent', 'children.parent'])
            ->where(function ($q) {
                $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
            })
            ->find($id);

        if (!$kegiatan) {
            return $this->error('Kegiatan tidak ditemukan.', 404);
        }

        $this->attachKodeKegiatanToItem($kegiatan);

        return $this->success(new KegiatanResource($kegiatan));
    }

    public function update(UpdateKegiatanRequest $request, $id)
    {
        $kegiatan = MstKegiatan::where(function ($q) {
            $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
        })->findOrFail($id);

        $isUsed = MstProgramKerja::where('ID_KEGIATAN', $id)->exists();
        if ($isUsed) {
            return $this->error('Kegiatan tidak bisa diubah karena sudah digunakan pada RKT/RKA.', 403);
        }

        $kegiatan->update($request->validated());

        $kegiatan->load(['parent.parent', 'children.parent']);
        $this->attachKodeKegiatanToItem($kegiatan);

        return $this->success(new KegiatanResource($kegiatan), 'Kegiatan berhasil diubah.');
    }

    public function destroy($id)
    {
        $kegiatan = MstKegiatan::where(function ($q) {
            $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
        })->findOrFail($id);

        $isUsed = MstProgramKerja::where('ID_KEGIATAN', $id)->exists();
        if ($isUsed) {
            return $this->error('Kegiatan tidak bisa dihapus karena sudah digunakan pada RKT/RKA.', 403);
        }

        $kegiatan->update(['IS_DELETE' => 1]);

        return $this->success(null, 'Kegiatan berhasil dihapus.');
    }

    private function attachKodeKegiatanToCollection(Collection $items): Collection
    {
        $orderMap = $this->buildSiblingOrderMap();
        $parentCache = [];

        return $items->map(function ($item) use ($orderMap, &$parentCache) {
            return $this->attachKodeKegiatanToItem($item, $orderMap, $parentCache);
        });
    }

    private function attachKodeKegiatanToItem(MstKegiatan $kegiatan, ?array $orderMap = null, array &$parentCache = []): MstKegiatan
    {
        $orderMap ??= $this->buildSiblingOrderMap();

        $kegiatan->KODE_KEGIATAN = $this->buildKodeKegiatan($kegiatan, $orderMap, $parentCache);

        if ($kegiatan->relationLoaded('parent') && $kegiatan->parent) {
            $kegiatan->parent->KODE_KEGIATAN = $this->buildKodeKegiatan($kegiatan->parent, $orderMap, $parentCache);
        }

        if ($kegiatan->relationLoaded('children')) {
            $kegiatan->setRelation('children', $kegiatan->children->map(function ($child) use ($orderMap, &$parentCache) {
                $child->KODE_KEGIATAN = $this->buildKodeKegiatan($child, $orderMap, $parentCache);
                return $child;
            }));
        }

        return $kegiatan;
    }

    private function buildKodeKegiatan(MstKegiatan $kegiatan, array $orderMap, array &$parentCache = []): string
    {
        $segments = [];
        $current = $kegiatan;

        while ($current) {
            $parentKey = $current->MST_ID_KEGIATAN ?? 'root';
            $position = $orderMap[$parentKey][$current->ID_KEGIATAN] ?? 1;
            $segments[] = (string) $position;

            $current = $this->resolveParentKegiatan($current, $parentCache);
        }

        return implode('.', array_reverse($segments));
    }

    private function buildSiblingOrderMap(): array
    {
        $items = MstKegiatan::query()
            ->where(function ($q) {
                $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
            })
            ->orderBy('MST_ID_KEGIATAN')
            ->orderBy('ID_KEGIATAN')
            ->get(['ID_KEGIATAN', 'MST_ID_KEGIATAN']);

        $orderMap = [];

        foreach ($items->groupBy(fn ($item) => $item->MST_ID_KEGIATAN ?? 'root') as $parentKey => $siblings) {
            foreach ($siblings->values() as $index => $sibling) {
                $orderMap[$parentKey][$sibling->ID_KEGIATAN] = $index + 1;
            }
        }

        return $orderMap;
    }

    private function resolveParentKegiatan(MstKegiatan $kegiatan, array &$parentCache = []): ?MstKegiatan
    {
        if ($kegiatan->MST_ID_KEGIATAN === null) {
            return null;
        }

        if ($kegiatan->relationLoaded('parent') && $kegiatan->parent) {
            $parentCache[$kegiatan->parent->ID_KEGIATAN] = $kegiatan->parent;
            return $kegiatan->parent;
        }

        if (! array_key_exists($kegiatan->MST_ID_KEGIATAN, $parentCache)) {
            $parentCache[$kegiatan->MST_ID_KEGIATAN] = MstKegiatan::with('parent')->find($kegiatan->MST_ID_KEGIATAN);
        }

        return $parentCache[$kegiatan->MST_ID_KEGIATAN];
    }

    // ================= EXPORT =================

    public function exportExcel(Request $request)
    {
        $dataList = $this->getExportData($request);

        return Excel::download(
            new KegiatanExport($dataList),
            'export_kegiatan_' . date('Ymd_His') . '.xlsx'
        );
    }

    public function exportPdf(Request $request)
    {
        $pdf = Pdf::loadView('exports.kegiatan_pdf', [
            'dataList' => $this->getExportData($request),
        ])->setPaper('a4', 'landscape');

        return $pdf->download('export_kegiatan_' . date('Ymd_His') . '.pdf');
    }

    private function getExportData(Request $request)
    {
        $query = MstKegiatan::with(['parent', 'programKerjas'])
            ->where(function ($q) {
                $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
            });

        if ($request->filled('tahun')) {
            $query->whereHas('programKerjas', function ($q) use ($request) {
                $q->where('ID_TA_ANGGARAN', $request->tahun);
            });
        }

        if ($request->filled('search')) {
            $this->applySearchFilter($query, $request->search);
        }

        return $query->get();
    }

    private function applySearchFilter($query, string $search): void
    {
        $keyword = '%' . $search . '%';

        $query->where(function ($q) use ($keyword) {
            $q->where('mst_kegiatan.DESKRIPSI_KEGIATAN', 'like', $keyword)
                ->orWhereHas('programKerjas', function ($sub) use ($keyword) {
                    $sub->where('PROGRAM_KERJA', 'like', $keyword)
                        ->orWhere('INDIKATOR', 'like', $keyword)
                        ->orWhereHas('tahunAnggaran', function ($tahun) use ($keyword) {
                            $tahun->where('DESKRIPSI_TAHUN_ANGGARAN', 'like', $keyword);
                        });
                })
                ->orWhereHas('children', function ($sub) use ($keyword) {
                    $sub->where(function ($child) {
                        $child->whereNull('mst_kegiatan.IS_DELETE')->orWhere('mst_kegiatan.IS_DELETE', 0);
                    })->where('mst_kegiatan.DESKRIPSI_KEGIATAN', 'like', $keyword);
                })
                ->orWhereHas('children.programKerjas', function ($sub) use ($keyword) {
                    $sub->where('PROGRAM_KERJA', 'like', $keyword)
                        ->orWhere('INDIKATOR', 'like', $keyword)
                        ->orWhereHas('tahunAnggaran', function ($tahun) use ($keyword) {
                            $tahun->where('DESKRIPSI_TAHUN_ANGGARAN', 'like', $keyword);
                        });
                });
        });
    }
}
