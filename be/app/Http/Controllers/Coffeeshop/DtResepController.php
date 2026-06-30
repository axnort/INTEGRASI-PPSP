<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Imports\HeadingRowCollectionImport;
use App\Support\Traits\HasCsvHtmlImport;
use App\Http\Resources\Coffeeshop\DtResepCollection;
use App\Http\Resources\Coffeeshop\DtResepResource;
use App\Http\Requests\Coffeeshop\ImportDtResepRequest;
use App\Http\Requests\Coffeeshop\ListDtResepRequest;
use App\Http\Requests\Coffeeshop\StoreDtResepRequest;
use App\Http\Requests\Coffeeshop\UpdateDtResepRequest;
use App\Models\DtResep;
use App\Models\MenuCoffeeshop;
use App\Models\MstBahanBaku;
use App\Services\Coffeeshop\MenuService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Maatwebsite\Excel\Facades\Excel;
use Throwable;

class DtResepController extends Controller
{
    use HasCsvHtmlImport;

    public function __construct(
        private readonly MenuService $menuService,
    ) {
    }

    public function index(ListDtResepRequest $request): JsonResponse
    {
        $query = DtResep::query()
            ->notDeleted()
            ->with(['menu', 'bahanBaku'])
            ->when($request->filled('search'), function (Builder $builder) use ($request): void {
                $search = trim((string) $request->query('search'));

                $builder->where(function (Builder $nested) use ($search): void {
                    $nested->whereHas('menu', function (Builder $menuQuery) use ($search): void {
                        $menuQuery->where('NAMA_MENU_COFFEESHOP', 'like', "%{$search}%");
                    })->orWhereHas('bahanBaku', function (Builder $bahanQuery) use ($search): void {
                        $bahanQuery->where('NAMA_BAHAN', 'like', "%{$search}%");
                    })->orWhere('SATUAN_BAHAN_RESEP', 'like', "%{$search}%");
                });
            })
            ->when($request->filled('menu_id'), function (Builder $builder) use ($request): void {
                $builder->where('ID_MENU_COFFEESHOP', (int) $request->query('menu_id'));
            })
            ->when($request->filled('bahan_baku_id'), function (Builder $builder) use ($request): void {
                $builder->where('ID_BAHAN_BAKU', (int) $request->query('bahan_baku_id'));
            })
            ->orderBy('ID_DT_RESEP', 'asc');

        if ($request->boolean('paginate', true)) {
            $perPage = max(1, min((int) $request->query('per_page', 10), 100));
            $paginator = $query->paginate($perPage);

            return (new DtResepCollection(collect($paginator->items())))
                ->additional([
                    'message' => 'Daftar resep berhasil diambil.',
                    'filters' => $request->only(['search', 'menu_id', 'bahan_baku_id']),
                    'meta' => [
                        'current_page' => $paginator->currentPage(),
                        'last_page' => $paginator->lastPage(),
                        'per_page' => $paginator->perPage(),
                        'total' => $paginator->total(),
                    ],
                ])
                ->response();
        }

        return (new DtResepCollection($query->get()))
            ->additional([
                'message' => 'Daftar resep berhasil diambil.',
                'filters' => $request->only(['search', 'menu_id', 'bahan_baku_id']),
            ])
            ->response();
    }

    public function store(StoreDtResepRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $identityErrors = $this->validateIdentityFields($validated);

        if ($identityErrors !== []) {
            return response()->json([
                'message' => 'Validasi gagal.',
                'errors' => $identityErrors,
            ], 422);
        }

        [$menu, $bahanBaku, $resolutionErrors] = $this->resolveRecipeRelations($validated);

        if ($resolutionErrors !== []) {
            return response()->json([
                'message' => 'Validasi gagal.',
                'errors' => $resolutionErrors,
            ], 422);
        }

        if ($this->hasDuplicateRecipe((int) $menu->ID_MENU_COFFEESHOP, (int) $bahanBaku->ID_BAHAN_BAKU)) {
            return response()->json([
                'message' => 'Resep untuk menu dan bahan baku tersebut sudah ada.',
                'errors' => [
                    'nama_bahan_baku' => ['Kombinasi menu dan bahan baku sudah terdaftar sebagai resep.'],
                ],
            ], 422);
        }

        $dtResep = DtResep::create([
            'ID_MENU_COFFEESHOP' => $menu->ID_MENU_COFFEESHOP,
            'ID_BAHAN_BAKU' => $bahanBaku->ID_BAHAN_BAKU,
            'KUANTITI_BAHAN_RESEP' => $validated['kuantiti'],
            'SATUAN_BAHAN_RESEP' => trim((string) $validated['satuan']),
            'IS_DELETE' => false,
        ])->load(['menu', 'bahanBaku']);

        $this->menuService->syncStoredHpp($menu);

        return (new DtResepResource($dtResep))
            ->additional([
                'message' => 'Resep berhasil ditambahkan.',
            ])
            ->response()
            ->setStatusCode(201);
    }

    public function show(DtResep $dtResep): JsonResponse
    {
        if ((bool) $dtResep->IS_DELETE) {
            return response()->json([
                'message' => 'Detail resep tidak ditemukan.',
            ], 404);
        }

        return (new DtResepResource($dtResep->load(['menu', 'bahanBaku'])))
            ->additional([
                'message' => 'Detail resep berhasil diambil.',
            ])
            ->response();
    }

    public function update(UpdateDtResepRequest $request, DtResep $dtResep): JsonResponse
    {
        if ((bool) $dtResep->IS_DELETE) {
            return response()->json([
                'message' => 'Detail resep tidak ditemukan.',
            ], 404);
        }

        $validated = $request->validated();
        $resolvedPayload = [
            'id_menu_coffeeshop' => array_key_exists('id_menu_coffeeshop', $validated)
                ? $validated['id_menu_coffeeshop']
                : (array_key_exists('menu', $validated) ? null : $dtResep->ID_MENU_COFFEESHOP),
            'menu' => $validated['menu'] ?? null,
            'id_bahan_baku' => array_key_exists('id_bahan_baku', $validated)
                ? $validated['id_bahan_baku']
                : (array_key_exists('nama_bahan_baku', $validated) ? null : $dtResep->ID_BAHAN_BAKU),
            'nama_bahan_baku' => $validated['nama_bahan_baku'] ?? null,
            'kuantiti' => $validated['kuantiti'] ?? $dtResep->KUANTITI_BAHAN_RESEP,
            'satuan' => $validated['satuan'] ?? $dtResep->SATUAN_BAHAN_RESEP,
        ];

        [$menu, $bahanBaku, $resolutionErrors] = $this->resolveRecipeRelations($resolvedPayload);

        if ($resolutionErrors !== []) {
            return response()->json([
                'message' => 'Validasi gagal.',
                'errors' => $resolutionErrors,
            ], 422);
        }

        if ($this->hasDuplicateRecipe(
            (int) $menu->ID_MENU_COFFEESHOP,
            (int) $bahanBaku->ID_BAHAN_BAKU,
            (int) $dtResep->ID_DT_RESEP
        )) {
            return response()->json([
                'message' => 'Resep untuk menu dan bahan baku tersebut sudah ada.',
                'errors' => [
                    'nama_bahan_baku' => ['Kombinasi menu dan bahan baku sudah terdaftar sebagai resep.'],
                ],
            ], 422);
        }

        $oldMenuId = (int) $dtResep->ID_MENU_COFFEESHOP;

        $dtResep->update([
            'ID_MENU_COFFEESHOP' => $menu->ID_MENU_COFFEESHOP,
            'ID_BAHAN_BAKU' => $bahanBaku->ID_BAHAN_BAKU,
            'KUANTITI_BAHAN_RESEP' => $resolvedPayload['kuantiti'],
            'SATUAN_BAHAN_RESEP' => trim((string) $resolvedPayload['satuan']),
        ]);

        $this->syncRecipeMenus([$oldMenuId, (int) $menu->ID_MENU_COFFEESHOP]);

        return (new DtResepResource($dtResep->fresh()->load(['menu', 'bahanBaku'])))
            ->additional([
                'message' => 'Resep berhasil diperbarui.',
            ])
            ->response();
    }

    public function destroy(DtResep $dtResep): JsonResponse
    {
        if ((bool) $dtResep->IS_DELETE) {
            return response()->json([
                'message' => 'Detail resep tidak ditemukan.',
            ], 404);
        }

        $menuId = (int) $dtResep->ID_MENU_COFFEESHOP;
        $dtResep->update([
            'IS_DELETE' => true,
        ]);
        $this->syncRecipeMenus([$menuId]);

        return response()->json([
            'message' => 'Resep berhasil dihapus.',
        ]);
    }

    public function importExcel(ImportDtResepRequest $request): JsonResponse
    {
        $file = $request->file('file');
        $requiredColumns = ['menu', 'nama_bahan_baku', 'kuantiti', 'satuan'];
        $columnAliases = [
            'menu' => 'menu',
            'nama_menu' => 'menu',
            'nama_menu_coffeeshop' => 'menu',
            'menu_coffeeshop' => 'menu',
            'nama_bahan_baku' => 'nama_bahan_baku',
            'nama_bahan' => 'nama_bahan_baku',
            'bahan_baku' => 'nama_bahan_baku',
            'kuantiti' => 'kuantiti',
            'kuantiti_bahan_resep' => 'kuantiti',
            'qty' => 'kuantiti',
            'satuan' => 'satuan',
            'satuan_bahan_resep' => 'satuan',
        ];
        $headings = [];
        $rows = collect();

        try {
            $import = new HeadingRowCollectionImport();
            $extension = strtolower((string) $file->getClientOriginalExtension());

            if ($extension === 'csv') {
                $rawRows = $this->readCsvImportRows($file->getRealPath(), 'File CSV tidak berisi data resep untuk diimport.');
                $rows = $this->parseManualRows($rawRows);
                $import->collection($rows);
            } elseif ($extension === 'xls' && $this->isHtmlSpreadsheet($file->getRealPath())) {
                $rawRows = $this->readHtmlSpreadsheetRows($file->getRealPath(), 'File template import tidak berisi data resep.');
                $rows = $this->parseManualRows($rawRows);
                $import->collection($rows);
            } elseif ($extension === 'xlsx') {
                $rawRows = \App\Support\SimpleXlsxReader::rows($file->getRealPath());
                $rows = $this->parseManualRows($rawRows);
                $import->collection($rows);
            } else {
                $collections = Excel::toCollection($import, $file);
                $rows = $collections->first() ?? collect();
            }
            $headings = $this->resolveImportHeadings($rows, $columnAliases);
        } catch (Throwable $exception) {
            report($exception);

            if (str_contains($exception->getMessage(), 'ZipArchive')) {
                return response()->json([
                    'message' => 'Import XLSX/XLS membutuhkan PHP extension ZIP di server. Aktifkan extension ZipArchive, atau simpan file sebagai CSV lalu import ulang.',
                    'errors' => [
                        'file' => ['Import XLSX/XLS membutuhkan PHP extension ZIP di server. Aktifkan extension ZipArchive, atau simpan file sebagai CSV lalu import ulang.'],
                    ],
                ], 422);
            }

            return response()->json([
                'message' => 'File Excel tidak dapat diproses.',
                'errors' => [
                    'file' => ['Pastikan file tidak rusak dan menggunakan template kolom yang benar.'],
                ],
            ], 422);
        }

        $missingColumns = array_values(array_diff($requiredColumns, $headings));

        if ($missingColumns !== []) {
            return response()->json([
                'message' => 'Format kolom file tidak sesuai.',
                'errors' => [
                    'file' => ['Kolom wajib: menu/nama_menu_coffeeshop, nama_bahan_baku/nama_bahan, kuantiti, satuan.'],
                ],
            ], 422);
        }

        if (! $rows instanceof Collection || $rows->isEmpty()) {
            return response()->json([
                'message' => 'File import tidak memiliki data resep.',
                'errors' => [
                    'file' => ['Tambahkan minimal satu baris data resep di bawah header.'],
                ],
            ], 422);
        }

        $preparedRows = [];
        $errors = [];
        $seenPairs = [];

        foreach ($rows->values() as $index => $row) {
            $rowNumber = $index + 2;
            $menuName = trim((string) $this->getImportValue($row, ['menu', 'nama_menu', 'nama_menu_coffeeshop', 'menu_coffeeshop']));
            $bahanName = trim((string) $this->getImportValue($row, ['nama_bahan_baku', 'nama_bahan', 'bahan_baku']));
            $kuantiti = $this->getImportValue($row, ['kuantiti', 'kuantiti_bahan_resep', 'qty']);
            $satuan = trim((string) $this->getImportValue($row, ['satuan', 'satuan_bahan_resep']));

            if ($menuName === '' && $bahanName === '' && ($kuantiti === null || $kuantiti === '') && $satuan === '') {
                continue;
            }

            $rowErrors = [];

            if ($menuName === '') {
                $rowErrors[] = 'Kolom menu wajib diisi.';
            }

            if ($bahanName === '') {
                $rowErrors[] = 'Kolom nama_bahan_baku wajib diisi.';
            }

            if ($kuantiti === null || $kuantiti === '' || ! is_numeric($kuantiti) || (float) $kuantiti <= 0) {
                $rowErrors[] = 'Kolom kuantiti harus berupa angka lebih dari 0.';
            }

            if ($satuan === '') {
                $rowErrors[] = 'Kolom satuan wajib diisi.';
            } else {
                $unitKey = strtolower($satuan);
                $conversionMap = [
                    'kg' => ['unit' => 'gram', 'factor' => 1000],
                    'ons' => ['unit' => 'gram', 'factor' => 100],
                    'g' => ['unit' => 'gram', 'factor' => 1],
                    'gram' => ['unit' => 'gram', 'factor' => 1],
                    'liter' => ['unit' => 'ml', 'factor' => 1000],
                    'l' => ['unit' => 'ml', 'factor' => 1000],
                    'ml' => ['unit' => 'ml', 'factor' => 1],
                    'pcs' => ['unit' => 'pcs', 'factor' => 1],
                    'buah' => ['unit' => 'pcs', 'factor' => 1],
                ];
                if (! array_key_exists($unitKey, $conversionMap)) {
                    $rowErrors[] = 'Satuan tidak dikenali.';
                } else {
                    $kuantiti = (float) $kuantiti * $conversionMap[$unitKey]['factor'];
                    $satuan = $conversionMap[$unitKey]['unit'];
                }
            }

            $menu = $menuName === '' ? null : $this->findMenuByName($menuName);
            if ($menuName !== '' && ! $menu instanceof MenuCoffeeshop) {
                $rowErrors[] = sprintf('Menu "%s" tidak ditemukan.', $menuName);
            }

            $bahanBaku = $bahanName === '' ? null : $this->findBahanBakuByName($bahanName);
            if ($bahanName !== '' && ! $bahanBaku instanceof MstBahanBaku) {
                $rowErrors[] = sprintf(
                    'Bahan baku "%s" tidak ditemukan di master bahan baku.',
                    $bahanName
                );
            }

            if ($bahanBaku instanceof MstBahanBaku && $satuan !== '') {
                $recipeFamily = $this->normalizeUnitFamily($satuan);
                $bahanFamily = $this->normalizeUnitFamily($bahanBaku->SATUAN_BAHAN_BAKU);

                if ($recipeFamily !== $bahanFamily) {
                    $rowErrors[] = sprintf(
                        'Satuan resep "%s" tidak sesuai dengan satuan bahan baku "%s" (%s).',
                        $satuan,
                        $bahanBaku->NAMA_BAHAN,
                        $bahanBaku->SATUAN_BAHAN_BAKU
                    );
                }
            }

            if ($menu instanceof MenuCoffeeshop && $bahanBaku instanceof MstBahanBaku) {
                $pairKey = $menu->ID_MENU_COFFEESHOP.'-'.$bahanBaku->ID_BAHAN_BAKU;

                if (isset($seenPairs[$pairKey])) {
                    $rowErrors[] = sprintf(
                        'Kombinasi menu dan bahan baku duplikat di file import (baris %d dan %d).',
                        $seenPairs[$pairKey],
                        $rowNumber
                    );
                } else {
                    $seenPairs[$pairKey] = $rowNumber;
                }
            }

            if ($rowErrors !== []) {
                $errors['baris_'.$rowNumber] = $rowErrors;
                continue;
            }

            $preparedRows[] = [
                'menu_id' => (int) $menu->ID_MENU_COFFEESHOP,
                'bahan_baku_id' => (int) $bahanBaku->ID_BAHAN_BAKU,
                'kuantiti' => $kuantiti,
                'satuan' => $satuan,
            ];
        }

        if ($errors !== []) {
            return response()->json([
                'message' => 'Import resep gagal divalidasi.',
                'errors' => $errors,
            ], 422);
        }

        if ($preparedRows === []) {
            return response()->json([
                'message' => 'Tidak ada data resep yang dapat diimpor.',
                'errors' => [
                    'file' => ['Semua baris kosong atau tidak memiliki data yang valid.'],
                ],
            ], 422);
        }

        $created = 0;
        $updated = 0;
        $affectedMenuIds = [];

        try {
            DB::transaction(function () use ($preparedRows, &$created, &$updated, &$affectedMenuIds): void {
                foreach ($preparedRows as $row) {
                    $dtResep = DtResep::query()
                        ->notDeleted()
                        ->where('ID_MENU_COFFEESHOP', $row['menu_id'])
                        ->where('ID_BAHAN_BAKU', $row['bahan_baku_id'])
                        ->first();

                    if ($dtResep instanceof DtResep) {
                        $dtResep->update([
                            'KUANTITI_BAHAN_RESEP' => $row['kuantiti'],
                            'SATUAN_BAHAN_RESEP' => $row['satuan'],
                        ]);
                        $updated++;
                    } else {
                        DtResep::create([
                            'ID_MENU_COFFEESHOP' => $row['menu_id'],
                            'ID_BAHAN_BAKU' => $row['bahan_baku_id'],
                            'KUANTITI_BAHAN_RESEP' => $row['kuantiti'],
                            'SATUAN_BAHAN_RESEP' => $row['satuan'],
                            'IS_DELETE' => false,
                        ]);
                        $created++;
                    }

                    $affectedMenuIds[] = $row['menu_id'];
                }
            });

            $this->syncRecipeMenus($affectedMenuIds);
        } catch (Throwable $exception) {
            report($exception);

            return response()->json([
                'message' => 'Import resep gagal diproses oleh sistem.',
                'errors' => [
                    'file' => ['Terjadi kesalahan saat menyimpan data import. Coba ulangi lagi.'],
                ],
            ], 500);
        }

        return response()->json([
            'message' => 'Import resep berhasil diproses.',
            'data' => [
                'total_baris' => count($preparedRows),
                'berhasil_tambah' => $created,
                'berhasil_update' => $updated,
            ],
        ], 201);
    }

    protected function validateIdentityFields(array $payload): array
    {
        $errors = [];

        if (empty($payload['id_menu_coffeeshop']) && trim((string) ($payload['menu'] ?? '')) === '') {
            $errors['menu'] = ['Pilih menu berdasarkan id_menu_coffeeshop atau isi nama menu.'];
        }

        if (empty($payload['id_bahan_baku']) && trim((string) ($payload['nama_bahan_baku'] ?? '')) === '') {
            $errors['nama_bahan_baku'] = ['Pilih bahan baku berdasarkan id_bahan_baku atau isi nama_bahan_baku.'];
        }

        return $errors;
    }

    protected function resolveRecipeRelations(array $payload): array
    {
        $errors = [];
        $menu = null;
        $bahanBaku = null;

        if (! empty($payload['id_menu_coffeeshop'])) {
            $menu = MenuCoffeeshop::query()
                ->notDeleted()
                ->find((int) $payload['id_menu_coffeeshop']);
        } elseif (trim((string) ($payload['menu'] ?? '')) !== '') {
            $menu = $this->findMenuByName((string) $payload['menu']);
        }

        if (! $menu instanceof MenuCoffeeshop) {
            $errors['menu'] = ['Menu tidak ditemukan.'];
        }

        if (! empty($payload['id_bahan_baku'])) {
            $bahanBaku = MstBahanBaku::query()
                ->notDeleted()
                ->find((int) $payload['id_bahan_baku']);
        } elseif (trim((string) ($payload['nama_bahan_baku'] ?? '')) !== '') {
            $bahanBaku = $this->findBahanBakuByName((string) $payload['nama_bahan_baku']);
        }

        if (! $bahanBaku instanceof MstBahanBaku) {
            $errors['nama_bahan_baku'] = ['Bahan baku tidak ditemukan di master bahan baku.'];
        }

        return [$menu, $bahanBaku, $errors];
    }

    protected function hasDuplicateRecipe(int $menuId, int $bahanBakuId, ?int $ignoreId = null): bool
    {
        return DtResep::query()
            ->notDeleted()
            ->where('ID_MENU_COFFEESHOP', $menuId)
            ->where('ID_BAHAN_BAKU', $bahanBakuId)
            ->when($ignoreId !== null, function (Builder $builder) use ($ignoreId): void {
                $builder->where('ID_DT_RESEP', '!=', $ignoreId);
            })
            ->exists();
    }

    protected function syncRecipeMenus(array $menuIds): void
    {
        foreach (array_values(array_unique(array_filter($menuIds))) as $menuId) {
            $menu = MenuCoffeeshop::query()
                ->notDeleted()
                ->find((int) $menuId);

            if ($menu instanceof MenuCoffeeshop) {
                $this->menuService->syncStoredHpp($menu);
            }
        }
    }

    protected function findMenuByName(string $menuName): ?MenuCoffeeshop
    {
        $normalized = mb_strtolower(trim($menuName));

        return MenuCoffeeshop::query()
            ->notDeleted()
            ->whereRaw('LOWER(TRIM(NAMA_MENU_COFFEESHOP)) = ?', [$normalized])
            ->first();
    }

    protected function findBahanBakuByName(string $bahanName): ?MstBahanBaku
    {
        $normalized = mb_strtolower(trim($bahanName));

        return MstBahanBaku::query()
            ->notDeleted()
            ->whereRaw('LOWER(TRIM(NAMA_BAHAN)) = ?', [$normalized])
            ->first();
    }

    protected function normalizeImportHeading(mixed $heading): string
    {
        $normalized = preg_replace('/^\xEF\xBB\xBF/', '', trim((string) $heading));
        $normalized = mb_strtolower($normalized);
        $normalized = preg_replace('/[^a-z0-9]+/i', '_', $normalized) ?? '';

        return trim($normalized, '_');
    }

    protected function getImportValue(mixed $row, array $keys): mixed
    {
        foreach ($keys as $key) {
            $normalizedKey = $this->normalizeImportHeading($key);

            if (data_get($row, $normalizedKey) !== null) {
                return data_get($row, $normalizedKey);
            }
        }

        return null;
    }

    protected function resolveImportHeadings(Collection $rows, array $columnAliases): array
    {
        $firstRow = $rows->first();

        if (! $firstRow instanceof Collection && ! is_array($firstRow)) {
            return [];
        }

        return collect($firstRow)
            ->keys()
            ->map(fn ($heading) => $this->normalizeImportHeading($heading))
            ->filter(fn (string $heading): bool => $heading !== '')
            ->map(fn (string $heading): string => $columnAliases[$heading] ?? $heading)
            ->values()
            ->all();
    }

    protected function normalizeUnitFamily(string $unit): string
    {
        $unit = strtolower(trim($unit));

        $massUnits = ['kg', 'g', 'gram', 'ons'];
        $volumeUnits = ['liter', 'l', 'ml'];
        $pieceUnits = ['pcs', 'buah'];

        if (in_array($unit, $massUnits, true)) {
            return 'gram';
        }

        if (in_array($unit, $volumeUnits, true)) {
            return 'ml';
        }

        if (in_array($unit, $pieceUnits, true)) {
            return 'pcs';
        }

        return $unit;
    }
}
