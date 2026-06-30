<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Resources\Coffeeshop\StokMenuCollection;
use App\Http\Resources\Coffeeshop\StokMenuResource;
use App\Http\Requests\Coffeeshop\LatestStokMenuRequest;
use App\Http\Requests\Coffeeshop\ListStokMenuRequest;
use App\Http\Requests\Coffeeshop\StoreStokMenuRequest;
use App\Http\Requests\Coffeeshop\UpdateStokMenuRequest;
use App\Models\StokMenu;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;

class StokMenuController extends Controller
{
    public function index(ListStokMenuRequest $request)
    {
        $query = StokMenu::query()
            ->with('menu')
            ->when($request->filled('search'), function ($builder) use ($request) {
                $search = trim($request->search);

                $builder->whereHas('menu', function ($menuQuery) use ($search) {
                    $menuQuery->where('NAMA_MENU_COFFEESHOP', 'like', "%{$search}%")
                        ->orWhere('KATEGORI_MENU', 'like', "%{$search}%");
                });
            })
            ->when($request->filled('menu_id'), function ($builder) use ($request) {
                $builder->where('ID_MENU_COFFEESHOP', $request->menu_id);
            })
            ->when($request->filled('tanggal'), function ($builder) use ($request) {
                $builder->whereDate('TGL_STOK_MENU', $request->tanggal);
            })
            ->when($request->filled('tanggal_dari'), function ($builder) use ($request) {
                $builder->whereDate('TGL_STOK_MENU', '>=', $request->tanggal_dari);
            })
            ->when($request->filled('tanggal_sampai'), function ($builder) use ($request) {
                $builder->whereDate('TGL_STOK_MENU', '<=', $request->tanggal_sampai);
            });

        $sortBy = $request->query('sort_by', 'TGL_STOK_MENU');
        $sortDirection = strtolower($request->query('sort_direction', 'desc')) === 'asc' ? 'asc' : 'desc';
        $allowedSorts = [
            'ID_STOK_MENU',
            'ID_MENU_COFFEESHOP',
            'TGL_STOK_MENU',
            'JML_STOK_MENU',
        ];

        if (! in_array($sortBy, $allowedSorts, true)) {
            $sortBy = 'TGL_STOK_MENU';
        }

        $query->orderBy($sortBy, $sortDirection)
            ->orderByDesc('ID_STOK_MENU');

        if ($request->boolean('paginate', true)) {
            $perPage = (int) $request->query('per_page', 10);
            $perPage = max(1, min($perPage, 100));

            $paginator = $query->paginate($perPage);

            return (new StokMenuCollection(collect($paginator->items())))
                ->additional([
                    'meta' => $this->paginationMeta($paginator),
                ])
                ->response();
        }

        return (new StokMenuCollection($query->get()))->response();
    }

    public function latest(LatestStokMenuRequest $request)
    {
        $today = now()->toDateString();
        $filters = [
            'search' => trim((string) $request->query('search', '')),
            'category' => trim((string) $request->query('category', '')),
        ];

        $summaryQuery = $this->buildLatestStockPerMenuQuery($today);
        $filteredQuery = $this->buildLatestStockPerMenuQuery($today)
            ->with('menu')
            ->when($filters['search'] !== '', function (Builder $builder) use ($filters) {
                $search = $filters['search'];

                $builder->whereHas('menu', function ($menuQuery) use ($search) {
                    $menuQuery->where('NAMA_MENU_COFFEESHOP', 'like', "%{$search}%")
                        ->orWhere('KATEGORI_MENU', 'like', "%{$search}%");
                });
            })
            ->when($filters['category'] !== '', function (Builder $builder) use ($filters) {
                $builder->whereHas('menu', function ($menuQuery) use ($filters) {
                    $menuQuery->where('KATEGORI_MENU', $filters['category']);
                });
            })
            ->orderByDesc('TGL_STOK_MENU')
            ->orderByDesc('ID_STOK_MENU');

        $summary = [
            'total_menu' => (clone $summaryQuery)->count(),
            'total_stock' => (int) ((clone $summaryQuery)->sum('JML_STOK_MENU') ?? 0),
            'last_update' => (clone $summaryQuery)->max('TGL_STOK_MENU'),
        ];

        $categories = (clone $summaryQuery)
            ->join(
                'menu_coffeeshop',
                'menu_coffeeshop.ID_MENU_COFFEESHOP',
                '=',
                'stok_menu.ID_MENU_COFFEESHOP',
            )
            ->whereNotNull('menu_coffeeshop.KATEGORI_MENU')
            ->where('menu_coffeeshop.KATEGORI_MENU', '!=', '')
            ->orderBy('menu_coffeeshop.KATEGORI_MENU')
            ->distinct()
            ->pluck('menu_coffeeshop.KATEGORI_MENU')
            ->values()
            ->all();

        if ($request->boolean('paginate', true)) {
            $perPage = max(1, min((int) $request->query('per_page', 10), 100));
            $paginator = $filteredQuery->paginate($perPage);

            return (new StokMenuCollection(collect($paginator->items())))
                ->additional([
                    'message' => 'Daftar stok menu terbaru berhasil diambil.',
                    'filters' => $filters,
                    'summary' => $summary,
                    'categories' => $categories,
                    'meta' => $this->paginationMeta($paginator),
                ])
                ->response();
        }

        return (new StokMenuCollection($filteredQuery->get()))
            ->additional([
                'message' => 'Daftar stok menu terbaru berhasil diambil.',
                'filters' => $filters,
                'summary' => $summary,
                'categories' => $categories,
            ])
            ->response();
    }

    public function store(StoreStokMenuRequest $request)
    {
        $validated = $request->validated();

        if ($this->hasDuplicateStockForDate(
            (int) $validated['ID_MENU_COFFEESHOP'],
            $validated['TGL_STOK_MENU']
        )) {
            return response()->json([
                'message' => 'Stok menu untuk tanggal tersebut sudah ada.',
                'errors' => [
                    'TGL_STOK_MENU' => ['Stok menu untuk menu ini pada tanggal tersebut sudah ada.'],
                ],
            ], 422);
        }

        $stokMenu = StokMenu::create([
            'ID_MENU_COFFEESHOP' => $validated['ID_MENU_COFFEESHOP'],
            'TGL_STOK_MENU' => $validated['TGL_STOK_MENU'],
            'JML_STOK_MENU' => $validated['JML_STOK_MENU'],
        ])->load('menu');

        return (new StokMenuResource($stokMenu))
            ->additional([
                'message' => 'Stok menu berhasil ditambahkan.',
            ])
            ->response()
            ->setStatusCode(201);
    }

    public function show(StokMenu $stokMenu)
    {
        return (new StokMenuResource($stokMenu->load('menu')))->response();
    }

    public function update(UpdateStokMenuRequest $request, StokMenu $stokMenu)
    {
        $validated = $request->validated();
        $resolvedMenuId = (int) ($validated['ID_MENU_COFFEESHOP'] ?? $stokMenu->ID_MENU_COFFEESHOP);
        $resolvedTanggal = $validated['TGL_STOK_MENU'] ?? $stokMenu->TGL_STOK_MENU;

        if ($this->hasDuplicateStockForDate($resolvedMenuId, $resolvedTanggal, (int) $stokMenu->ID_STOK_MENU)) {
            return response()->json([
                'message' => 'Stok menu untuk tanggal tersebut sudah ada.',
                'errors' => [
                    'TGL_STOK_MENU' => ['Stok menu untuk menu ini pada tanggal tersebut sudah ada.'],
                ],
            ], 422);
        }

        $stokMenu->update($validated);

        return (new StokMenuResource($stokMenu->fresh()->load('menu')))
            ->additional([
                'message' => 'Stok menu berhasil diperbarui.',
            ])
            ->response();
    }

    public function destroy(StokMenu $stokMenu)
    {
        $stokMenu->delete();

        return response()->json([
            'message' => 'Stok menu berhasil dihapus.',
        ]);
    }

    protected function hasDuplicateStockForDate(int $menuId, string $tanggal, ?int $ignoreStokId = null): bool
    {
        return StokMenu::query()
            ->where('ID_MENU_COFFEESHOP', $menuId)
            ->whereDate('TGL_STOK_MENU', $tanggal)
            ->when($ignoreStokId !== null, function ($builder) use ($ignoreStokId) {
                $builder->where('ID_STOK_MENU', '!=', $ignoreStokId);
            })
            ->exists();
    }

    protected function buildLatestStockPerMenuQuery(string $date): Builder
    {
        return StokMenu::query()
            ->whereRaw(
                'ID_STOK_MENU = (
                    SELECT latest.ID_STOK_MENU
                    FROM stok_menu AS latest
                    WHERE latest.ID_MENU_COFFEESHOP = stok_menu.ID_MENU_COFFEESHOP
                      AND DATE(latest.TGL_STOK_MENU) <= ?
                    ORDER BY latest.TGL_STOK_MENU DESC, latest.ID_STOK_MENU DESC
                    LIMIT 1
                )',
                [$date],
            );
    }

    protected function paginationMeta(LengthAwarePaginator $paginator): array
    {
        return [
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
        ];
    }
}
