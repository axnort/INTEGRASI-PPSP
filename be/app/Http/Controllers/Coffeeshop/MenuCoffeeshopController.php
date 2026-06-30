<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Imports\HeadingRowCollectionImport;
use App\Support\Traits\HasCsvHtmlImport;
use App\Http\Resources\Coffeeshop\MenuCoffeeshopCollection;
use App\Http\Resources\Coffeeshop\MenuCoffeeshopResource;
use App\Http\Requests\Coffeeshop\ImportMenuCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\ListMenuCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\StoreMenuCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\UpdateMenuCoffeeshopRequest;
use App\Models\MenuCoffeeshop;
use App\Services\Coffeeshop\MenuService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Maatwebsite\Excel\Facades\Excel;
use Throwable;

class MenuCoffeeshopController extends Controller
{
    use HasCsvHtmlImport;

    private const MAX_MENU_PHOTO_LINK_LENGTH = 255;

    public function __construct(
        private readonly MenuService $menuService,
    ) {
    }

    public function index(ListMenuCoffeeshopRequest $request): JsonResponse
    {
        $query = MenuCoffeeshop::query()->notDeleted();

        if ($request->filled('search')) {
            $query->where('NAMA_MENU_COFFEESHOP', 'like', '%' . $request->search . '%');
        }

        $data = $query->orderBy('ID_MENU_COFFEESHOP', 'asc')->get();

        return $this->success(new MenuCoffeeshopCollection($data), 'Data menu berhasil ditampilkan');
    }

    public function store(StoreMenuCoffeeshopRequest $request): JsonResponse
    {
        $menu = MenuCoffeeshop::create([
            'NAMA_MENU_COFFEESHOP' => $request->NAMA_MENU_COFFEESHOP,
            'HARGA_JUAL_MENU' => $request->HARGA_JUAL_MENU,
            'KATEGORI_MENU' => $request->KATEGORI_MENU,
            'LINK_FOTO_MENU' => $request->LINK_FOTO_MENU,
            'IS_DELETE' => false,
        ]);
        $menu = $this->menuService->syncStoredHpp($menu);

        return $this->success(new MenuCoffeeshopResource($menu), 'Menu berhasil ditambahkan', 201);
    }

    public function show($menuCoffeeshop): JsonResponse
    {
        $menu = MenuCoffeeshop::query()
            ->notDeleted()
            ->find($menuCoffeeshop);

        if (!$menu) {
            return $this->notFound('Menu tidak ditemukan');
        }

        return $this->success(new MenuCoffeeshopResource($menu), 'Detail menu berhasil diambil');
    }

    public function update(UpdateMenuCoffeeshopRequest $request, MenuCoffeeshop $menuCoffeeshop): JsonResponse
    {
        if ((bool) $menuCoffeeshop->IS_DELETE) {
            return $this->notFound('Menu tidak ditemukan');
        }

        $menuCoffeeshop->update([
            'NAMA_MENU_COFFEESHOP' => $request->NAMA_MENU_COFFEESHOP,
            'HARGA_JUAL_MENU' => $request->HARGA_JUAL_MENU,
            'KATEGORI_MENU' => $request->KATEGORI_MENU,
            'LINK_FOTO_MENU' => $request->LINK_FOTO_MENU,
        ]);
        $menuCoffeeshop = $this->menuService->syncStoredHpp($menuCoffeeshop);

        return $this->success(new MenuCoffeeshopResource($menuCoffeeshop), 'Menu berhasil diupdate');
    }

    public function destroy(MenuCoffeeshop $menuCoffeeshop): JsonResponse
    {
        if ((bool) $menuCoffeeshop->IS_DELETE) {
            return $this->notFound('Menu tidak ditemukan');
        }

        $relasiAktif = array_filter(
            $this->countMenuRelations($menuCoffeeshop),
            fn (int $count): bool => $count > 0
        );

        if ($relasiAktif !== []) {
            return $this->error(
                'Menu tidak bisa dihapus karena masih digunakan pada '.$this->formatMenuRelationLabels(array_keys($relasiAktif)).'.',
                409,
                [
                    'relasi_aktif' => $relasiAktif,
                ],
            );
        }

        $menuCoffeeshop->update([
            'IS_DELETE' => true,
        ]);

        return $this->success(null, 'Menu berhasil dihapus');
    }

    public function importExcel(ImportMenuCoffeeshopRequest $request): JsonResponse
    {
        $file = $request->file('file');
        $requiredColumns = ['nama_menu_coffeeshop', 'harga_jual_menu', 'kategori_menu'];
        $columnAliases = [
            'nama_menu_coffeeshop' => 'nama_menu_coffeeshop',
            'nama_menu' => 'nama_menu_coffeeshop',
            'menu' => 'nama_menu_coffeeshop',
            'harga_jual_menu' => 'harga_jual_menu',
            'harga_jual' => 'harga_jual_menu',
            'harga' => 'harga_jual_menu',
            'kategori_menu' => 'kategori_menu',
            'kategori' => 'kategori_menu',
            'category' => 'kategori_menu',
            'link_foto_menu' => 'link_foto_menu',
            'foto_menu' => 'link_foto_menu',
            'link_foto' => 'link_foto_menu',
            'foto' => 'link_foto_menu',
        ];
        $headings = [];
        $rows = collect();

        try {
            $import = new HeadingRowCollectionImport();
            $extension = strtolower((string) $file->getClientOriginalExtension());

            if ($extension === 'csv') {
                $rawRows = $this->readCsvImportRows($file->getRealPath(), 'File CSV tidak berisi data menu untuk diimport.');
                $rows = $this->parseManualRows($rawRows);
                $import->collection($rows);
            } elseif ($extension === 'xls' && $this->isHtmlSpreadsheet($file->getRealPath())) {
                $rawRows = $this->readHtmlSpreadsheetRows($file->getRealPath(), 'File template import tidak berisi data menu.');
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
                return $this->error(
                    'Import XLSX/XLS membutuhkan PHP extension ZIP di server. Aktifkan extension ZipArchive, atau simpan file sebagai CSV lalu import ulang.',
                    422,
                    [
                        'file' => ['Import XLSX/XLS membutuhkan PHP extension ZIP di server. Aktifkan extension ZipArchive, atau simpan file sebagai CSV lalu import ulang.'],
                    ],
                );
            }

            return $this->error(
                'File Excel tidak dapat diproses.',
                422,
                [
                    'file' => ['Pastikan file tidak rusak dan menggunakan template kolom yang benar.'],
                ],
            );
        }

        $missingColumns = array_values(array_diff($requiredColumns, $headings));

        if ($missingColumns !== []) {
            return $this->error(
                'Format kolom file tidak sesuai.',
                422,
                [
                    'file' => ['Kolom wajib: nama_menu_coffeeshop/nama_menu, harga_jual_menu/harga_jual, kategori_menu/kategori. Kolom link_foto_menu opsional.'],
                ],
            );
        }

        if (! $rows instanceof Collection || $rows->isEmpty()) {
            return $this->error(
                'File import tidak memiliki data menu.',
                422,
                [
                    'file' => ['Tambahkan minimal satu baris data menu di bawah header.'],
                ],
            );
        }

        $preparedRows = [];
        $errors = [];
        $seenNames = [];

        foreach ($rows->values() as $index => $row) {
            $rowNumber = $index + 2;
            $namaMenu = trim((string) $this->getImportValue($row, ['nama_menu_coffeeshop', 'nama_menu', 'menu']));
            $hargaJual = $this->getImportValue($row, ['harga_jual_menu', 'harga_jual', 'harga']);
            $kategori = trim((string) $this->getImportValue($row, ['kategori_menu', 'kategori', 'category']));
            $linkFoto = trim((string) $this->getImportValue($row, ['link_foto_menu', 'foto_menu', 'link_foto', 'foto']));

            if ($namaMenu === '' && ($hargaJual === null || $hargaJual === '') && $kategori === '' && $linkFoto === '') {
                continue;
            }

            $rowErrors = [];

            if ($namaMenu === '') {
                $rowErrors[] = 'Kolom nama_menu_coffeeshop wajib diisi.';
            } elseif (mb_strlen($namaMenu) > 255) {
                $rowErrors[] = 'Kolom nama_menu_coffeeshop maksimal 255 karakter.';
            }

            if ($hargaJual === null || $hargaJual === '' || ! is_numeric($hargaJual) || (float) $hargaJual < 0) {
                $rowErrors[] = 'Kolom harga_jual_menu harus berupa angka 0 atau lebih.';
            }

            if ($kategori === '') {
                $rowErrors[] = 'Kolom kategori_menu wajib diisi.';
            } elseif (mb_strlen($kategori) > 100) {
                $rowErrors[] = 'Kolom kategori_menu maksimal 100 karakter.';
            }

            if ($linkFoto !== '') {
                if (mb_strlen($linkFoto) > self::MAX_MENU_PHOTO_LINK_LENGTH) {
                    $rowErrors[] = 'Kolom link_foto_menu maksimal '.self::MAX_MENU_PHOTO_LINK_LENGTH.' karakter.';
                } elseif (filter_var($linkFoto, FILTER_VALIDATE_URL) === false) {
                    $rowErrors[] = 'Kolom link_foto_menu harus berisi URL yang valid.';
                }
            }

            if ($namaMenu !== '') {
                $normalizedName = mb_strtolower($namaMenu);

                if (isset($seenNames[$normalizedName])) {
                    $rowErrors[] = sprintf(
                        'Nama menu duplikat di file import (baris %d dan %d).',
                        $seenNames[$normalizedName],
                        $rowNumber
                    );
                } else {
                    $seenNames[$normalizedName] = $rowNumber;
                }
            }

            if ($rowErrors !== []) {
                $errors['baris_'.$rowNumber] = $rowErrors;
                continue;
            }

            $preparedRows[] = [
                'NAMA_MENU_COFFEESHOP' => $namaMenu,
                'HARGA_JUAL_MENU' => (float) $hargaJual,
                'HARGA_POKOK_MENU' => 0,
                'KATEGORI_MENU' => $kategori,
                'LINK_FOTO_MENU' => $linkFoto !== '' ? $linkFoto : null,
            ];
        }

        if ($errors !== []) {
            return $this->error(
                sprintf(
                    'Import menu gagal divalidasi. Terdapat %d baris bermasalah.',
                    count($errors)
                ),
                422,
                $errors,
            );
        }

        if ($preparedRows === []) {
            return $this->error(
                'Tidak ada data menu yang dapat diimpor.',
                422,
                [
                    'file' => ['Semua baris kosong atau tidak memiliki data yang valid.'],
                ],
            );
        }

        $created = 0;
        $updated = 0;

        try {
            DB::transaction(function () use ($preparedRows, &$created, &$updated): void {
                foreach ($preparedRows as $row) {
                    $menu = $this->findMenuByName($row['NAMA_MENU_COFFEESHOP']);

                    if ($menu instanceof MenuCoffeeshop) {
                        $menu->update($row);
                        $this->menuService->syncStoredHpp($menu->fresh());
                        $updated++;
                    } else {
                        $menu = MenuCoffeeshop::query()->create($row);
                        $this->menuService->syncStoredHpp($menu);
                        $created++;
                    }
                }
            });
        } catch (Throwable $exception) {
            report($exception);

            return $this->error(
                'Import menu gagal diproses oleh sistem.',
                500,
                [
                    'file' => ['Terjadi kesalahan saat menyimpan data import. Coba ulangi lagi.'],
                ],
            );
        }

        return $this->success([
                'total_baris' => count($preparedRows),
                'berhasil_tambah' => $created,
                'berhasil_update' => $updated,
                'hpp_default' => 0,
            ],
            'Import menu berhasil diproses.',
            201,
        );
    }

    public function hpp(MenuCoffeeshop $menuCoffeeshop): JsonResponse
    {
        if ((bool) $menuCoffeeshop->IS_DELETE) {
            return $this->notFound('Menu tidak ditemukan');
        }

        $menuCoffeeshop = $this->menuService->syncStoredHpp($menuCoffeeshop);
        $calculation = $this->menuService->calculateHpp($menuCoffeeshop);

        return $this->success([
                'id_menu_coffeeshop' => $menuCoffeeshop->ID_MENU_COFFEESHOP,
                'nama_menu_coffeeshop' => $menuCoffeeshop->NAMA_MENU_COFFEESHOP,
                'harga_pokok_menu' => $calculation['hpp'],
                'harga_pokok_menu_tersimpan' => $menuCoffeeshop->HARGA_POKOK_MENU,
                'selisih_hpp' => round($calculation['hpp'] - (float) ($menuCoffeeshop->HARGA_POKOK_MENU ?? 0), 2),
                'sumber_hpp' => $calculation['sumber_hpp'],
                'detail_bahan' => $calculation['detail_bahan'],
                'catatan' => $calculation['catatan'],
            ],
            $calculation['sumber_hpp'] === 'resep'
                ? 'HPP menu berhasil dihitung dari resep'
                : 'HPP menu ditampilkan menggunakan nilai tersimpan karena resep belum tersedia atau belum lengkap',
        );
    }

    protected function countMenuRelations(MenuCoffeeshop $menuCoffeeshop): array
    {
        return [
            'stok_menu' => $menuCoffeeshop->stokMenu()->count(),
            'dt_resep' => $menuCoffeeshop->resep()->count(),
            'dt_promo' => $menuCoffeeshop->detailPromo()->count(),
            'keranjang_coffeeshop' => $menuCoffeeshop->keranjang()->count(),
            'dt_penjualan' => $menuCoffeeshop->detailPenjualan()->count(),
        ];
    }

    protected function formatMenuRelationLabels(array $relationKeys): string
    {
        $labels = collect($relationKeys)
            ->map(fn (string $key): string => match ($key) {
                'stok_menu' => 'stok',
                'dt_resep' => 'resep',
                'dt_promo' => 'promo',
                'keranjang_coffeeshop' => 'keranjang',
                'dt_penjualan' => 'penjualan',
                default => 'data lain',
            })
            ->unique()
            ->values();

        if ($labels->count() <= 1) {
            return $labels->first() ?? 'data lain';
        }

        if ($labels->count() === 2) {
            return $labels->implode(' atau ');
        }

        $lastLabel = $labels->pop();

        return $labels->implode(', ').', atau '.$lastLabel;
    }

    protected function findMenuByName(string $menuName): ?MenuCoffeeshop
    {
        $normalized = mb_strtolower(trim($menuName));

        return MenuCoffeeshop::query()
            ->notDeleted()
            ->whereRaw('LOWER(TRIM(NAMA_MENU_COFFEESHOP)) = ?', [$normalized])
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
}
