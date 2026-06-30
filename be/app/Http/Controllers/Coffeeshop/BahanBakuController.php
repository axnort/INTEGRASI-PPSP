<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Imports\HeadingRowCollectionImport;
use App\Support\Traits\HasCsvHtmlImport;
use App\Http\Resources\Coffeeshop\BahanBakuCollection;
use App\Http\Resources\Coffeeshop\BahanBakuResource;
use App\Http\Requests\Coffeeshop\ImportBahanBakuRequest;
use App\Http\Requests\Coffeeshop\ListBahanBakuRequest;
use App\Http\Requests\Coffeeshop\StoreBahanBakuRequest;
use App\Http\Requests\Coffeeshop\UpdateBahanBakuRequest;
use App\Models\MstBahanBaku;
use App\Services\Coffeeshop\BahanBakuService;
use Illuminate\Http\JsonResponse;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Maatwebsite\Excel\Facades\Excel;
use Throwable;

class BahanBakuController extends Controller
{
    use HasCsvHtmlImport;

    private const UNIT_FACTORS = [
        'kg' => ['family' => 'mass', 'factor' => 1000],
        'ons' => ['family' => 'mass', 'factor' => 100],
        'g' => ['family' => 'mass', 'factor' => 1],
        'gram' => ['family' => 'mass', 'factor' => 1],

        'liter' => ['family' => 'volume', 'factor' => 1000],
        'l' => ['family' => 'volume', 'factor' => 1000],
        'ml' => ['family' => 'volume', 'factor' => 1],

        'pcs' => ['family' => 'piece', 'factor' => 1],
        'buah' => ['family' => 'piece', 'factor' => 1],
    ];

    public function __construct(
        private readonly BahanBakuService $bahanBakuService,
    ) {
    }

    public function index(ListBahanBakuRequest $request): JsonResponse
    {
        $filters = $request->only([
            'search',
        ]);
        $paginate = $request->boolean('paginate', true);
        $perPage = max(1, min((int) $request->input('per_page', 10), 100));
        $result = $this->bahanBakuService->list($filters['search'] ?? null, $paginate, $perPage);

        if ($result instanceof LengthAwarePaginator) {
            return (new BahanBakuCollection(collect($result->items())))
                ->additional([
                    'message' => 'Daftar bahan baku berhasil diambil.',
                    'filters' => $filters,
                    'meta' => $this->paginationMeta($result),
                ])
                ->response();
        }

        return (new BahanBakuCollection($result))
            ->additional([
                'message' => 'Daftar bahan baku berhasil diambil.',
                'filters' => $filters,
            ])
            ->response();
    }

    public function store(StoreBahanBakuRequest $request): JsonResponse
    {
        $bahanBaku = $this->bahanBakuService->store($request->validated());

        return (new BahanBakuResource($bahanBaku))
            ->additional([
            'message' => 'Bahan baku berhasil ditambahkan.',
            ])
            ->response()
            ->setStatusCode(201);
    }

    public function show(MstBahanBaku $bahanBaku): JsonResponse
    {
        $bahanBaku = $this->bahanBakuService->show($bahanBaku);

        if ($bahanBaku === null) {
            return response()->json([
                'message' => 'Data bahan baku tidak tersedia.',
            ], 404);
        }

        return (new BahanBakuResource($bahanBaku))
            ->additional([
                'message' => 'Detail bahan baku berhasil diambil.',
            ])
            ->response();
    }

    public function update(UpdateBahanBakuRequest $request, MstBahanBaku $bahanBaku): JsonResponse
    {
        $bahanBaku = $this->bahanBakuService->update($bahanBaku, $request->validated());

        if ($bahanBaku === null) {
            return response()->json([
                'message' => 'Data bahan baku tidak tersedia.',
            ], 404);
        }

        return (new BahanBakuResource($bahanBaku))
            ->additional([
                'message' => 'Bahan baku berhasil diperbarui.',
            ])
            ->response();
    }

    public function destroy(MstBahanBaku $bahanBaku): JsonResponse
    {
        if ($bahanBaku->resep()->notDeleted()->exists()) {
            return response()->json([
                'message' => 'Bahan baku tidak bisa dihapus karena masih dipakai pada resep menu.',
            ], 422);
        }

        $deleted = $this->bahanBakuService->destroy($bahanBaku);

        if (! $deleted) {
            return response()->json([
                'message' => 'Data bahan baku tidak tersedia.',
            ], 404);
        }

        return response()->json([
            'message' => 'Bahan baku berhasil dihapus.',
        ]);
    }

    public function importExcel(ImportBahanBakuRequest $request): JsonResponse
    {
        $file = $request->file('file');
        $requiredColumns = ['nama_bahan', 'kuantiti_stok_bahan', 'satuan_bahan_baku'];
        $columnAliases = [
            'nama_bahan' => 'nama_bahan',
            'nama_bahan_baku' => 'nama_bahan',
            'bahan_baku' => 'nama_bahan',
            'kuantiti_stok_bahan' => 'kuantiti_stok_bahan',
            'kuantiti_stok' => 'kuantiti_stok_bahan',
            'kuantiti' => 'kuantiti_stok_bahan',
            'qty' => 'kuantiti_stok_bahan',
            'stok' => 'kuantiti_stok_bahan',
            'satuan_bahan_baku' => 'satuan_bahan_baku',
            'satuan' => 'satuan_bahan_baku',
        ];
        $headings = [];
        $rows = collect();

        try {
            $import = new HeadingRowCollectionImport();
            $extension = strtolower((string) $file->getClientOriginalExtension());

            if ($extension === 'csv') {
                $rawRows = $this->readCsvImportRows($file->getRealPath(), 'File CSV tidak berisi data bahan baku untuk diimport.');
                $rows = $this->parseManualRows($rawRows);
                $import->collection($rows);
            } elseif ($extension === 'xls' && $this->isHtmlSpreadsheet($file->getRealPath())) {
                $rawRows = $this->readHtmlSpreadsheetRows($file->getRealPath(), 'File template import tidak berisi data bahan baku.');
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
                    'file' => ['Kolom wajib: nama_bahan_baku/nama_bahan, kuantiti/kuantiti_stok_bahan, satuan_bahan_baku/satuan.'],
                ],
            ], 422);
        }

        if (! $rows instanceof Collection || $rows->isEmpty()) {
            return response()->json([
                'message' => 'File import tidak memiliki data bahan baku.',
                'errors' => [
                    'file' => ['Tambahkan minimal satu baris data bahan baku di bawah header.'],
                ],
            ], 422);
        }

        $preparedRows = [];
        $errors = [];
        $seenNames = [];

        foreach ($rows->values() as $index => $row) {
            $rowNumber = $index + 2;
            $namaBahan = trim((string) $this->getImportValue($row, ['nama_bahan', 'nama_bahan_baku', 'bahan_baku']));
            $kuantiti = $this->getImportValue($row, ['kuantiti_stok_bahan', 'kuantiti_stok', 'kuantiti', 'qty', 'stok']);
            $satuan = trim((string) $this->getImportValue($row, ['satuan_bahan_baku', 'satuan']));

            if ($namaBahan === '' && ($kuantiti === null || $kuantiti === '') && $satuan === '') {
                continue;
            }

            $rowErrors = [];

            if ($namaBahan === '') {
                $rowErrors[] = 'Kolom nama_bahan wajib diisi.';
            } elseif (mb_strlen($namaBahan) > 100) {
                $rowErrors[] = 'Kolom nama_bahan maksimal 100 karakter.';
            }

            if ($kuantiti === null || $kuantiti === '' || ! is_numeric($kuantiti) || (float) $kuantiti < 0) {
                $rowErrors[] = 'Kolom kuantiti_stok_bahan harus berupa angka 0 atau lebih.';
            }

            $validUnits = ['kg', 'gram', 'ons', 'liter', 'ml', 'buah', 'pcs'];
            $normalizedSatuan = strtolower($satuan);

            if ($satuan === '') {
                $rowErrors[] = 'Kolom satuan_bahan_baku wajib diisi.';
            } elseif (mb_strlen($satuan) > 50) {
                $rowErrors[] = 'Kolom satuan_bahan_baku maksimal 50 karakter.';
            } elseif (! in_array($normalizedSatuan, $validUnits, true)) {
                $rowErrors[] = 'Satuan tidak valid. Pilih salah satu dari: kg, gram, ons, liter, ml, buah, pcs.';
            }

            if ($namaBahan !== '') {
                $normalizedName = mb_strtolower($namaBahan);

                if (isset($seenNames[$normalizedName])) {
                    $rowErrors[] = sprintf(
                        'Nama bahan baku duplikat di file import (baris %d dan %d).',
                        $seenNames[$normalizedName],
                        $rowNumber
                    );
                } else {
                    $seenNames[$normalizedName] = $rowNumber;
                }

                $existingBahan = $this->findBahanBakuByName($namaBahan);
                if ($existingBahan instanceof MstBahanBaku && $satuan !== '') {
                    $existingSatuan = strtolower(trim($existingBahan->SATUAN_BAHAN_BAKU));
                    
                    if (in_array($normalizedSatuan, $validUnits, true)) {
                        $inputMeta = self::UNIT_FACTORS[$normalizedSatuan] ?? null;
                        $existingMeta = self::UNIT_FACTORS[$existingSatuan] ?? null;

                        if ($inputMeta === null || $existingMeta === null || $inputMeta['family'] !== $existingMeta['family']) {
                            $rowErrors[] = sprintf(
                                'Satuan untuk bahan baku "%s" tidak dapat diubah dari "%s" menjadi "%s".',
                                $existingBahan->NAMA_BAHAN,
                                $existingBahan->SATUAN_BAHAN_BAKU,
                                $satuan
                            );
                        } else {
                            if ($normalizedSatuan !== $existingSatuan) {
                                $kuantiti = (float) $kuantiti * ($inputMeta['factor'] / $existingMeta['factor']);
                                $satuan = $existingBahan->SATUAN_BAHAN_BAKU;
                            }
                        }
                    }
                }
            }

            if ($rowErrors !== []) {
                $errors['baris_'.$rowNumber] = $rowErrors;
                continue;
            }

            $preparedRows[] = [
                'nama_bahan' => $namaBahan,
                'kuantiti_stok_bahan' => (float) $kuantiti,
                'harga_beli' => 0,
                'satuan_bahan_baku' => $satuan,
            ];
        }

        if ($errors !== []) {
            return response()->json([
                'message' => sprintf(
                    'Import bahan baku gagal divalidasi. Terdapat %d baris bermasalah.',
                    count($errors)
                ),
                'errors' => $errors,
            ], 422);
        }

        if ($preparedRows === []) {
            return response()->json([
                'message' => 'Tidak ada data bahan baku yang dapat diimpor.',
                'errors' => [
                    'file' => ['Semua baris kosong atau tidak memiliki data yang valid.'],
                ],
            ], 422);
        }

        $created = 0;
        $updated = 0;

        try {
            DB::transaction(function () use ($preparedRows, &$created, &$updated): void {
                foreach ($preparedRows as $row) {
                    $bahanBaku = $this->findBahanBakuByName($row['nama_bahan']);

                    if ($bahanBaku instanceof MstBahanBaku) {
                        $this->bahanBakuService->update($bahanBaku, $row);
                        $updated++;
                    } else {
                        $this->bahanBakuService->store($row);
                        $created++;
                    }
                }
            });
        } catch (Throwable $exception) {
            report($exception);

            return response()->json([
                'message' => 'Import bahan baku gagal diproses oleh sistem.',
                'errors' => [
                    'file' => ['Terjadi kesalahan saat menyimpan data import. Coba ulangi lagi.'],
                ],
            ], 500);
        }

        return response()->json([
            'message' => 'Import bahan baku berhasil diproses.',
            'data' => [
                'total_baris' => count($preparedRows),
                'berhasil_tambah' => $created,
                'berhasil_update' => $updated,
                'harga_beli_default' => 0,
            ],
        ], 201);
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

    protected function findBahanBakuByName(string $namaBahan): ?MstBahanBaku
    {
        $normalized = mb_strtolower(trim($namaBahan));

        return MstBahanBaku::query()
            ->whereRaw('LOWER(TRIM(NAMA_BAHAN)) = ?', [$normalized])
            ->where(function ($builder): void {
                $builder->whereNull('IS_DELETE')
                    ->orWhere('IS_DELETE', false);
            })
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
