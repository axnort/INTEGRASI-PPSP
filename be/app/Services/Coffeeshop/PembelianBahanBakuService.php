<?php

namespace App\Services\Coffeeshop;

use App\Models\DtPembelianBahanBaku;
use App\Models\MstBahanBaku;
use App\Models\TrPembelianBahanBaku;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use Illuminate\Validation\ValidationException;

class PembelianBahanBakuService
{
    public function list(array $filters = [], bool $paginate = true, int $perPage = 10): LengthAwarePaginator|Collection
    {
        $query = TrPembelianBahanBaku::query()
            ->with([
                'jadwalCoffeeshop',
                'detailPembelian' => fn ($detailQuery) => $detailQuery
                    ->with('bahanBaku')
                    ->orderBy('ID_DT_PEMBELIAN_BAHAN'),
            ])
            ->withCount('detailPembelian');

        if (! empty($filters['search'])) {
            $search = trim((string) $filters['search']);

            $query->where(function ($builder) use ($search) {
                $builder->where('LINK_NOTA_PEMBELIAN', 'like', "%{$search}%")
                    ->orWhere('TOTAL_PEMBELIAN', 'like', "%{$search}%")
                    ->orWhereHas('detailPembelian', function ($detailQuery) use ($search) {
                        $detailQuery->where('SATUAN_PEMBELIAN_BAHAN_BAKU', 'like', "%{$search}%")
                            ->orWhere('JUMLAH_PEMBELIAN', 'like', "%{$search}%")
                            ->orWhereHas('bahanBaku', function ($bahanQuery) use ($search) {
                                $bahanQuery->where('NAMA_BAHAN', 'like', "%{$search}%");

                                if (ctype_digit($search)) {
                                    $bahanQuery->orWhere('ID_BAHAN_BAKU', (int) $search);
                                }
                            });
                    });

                if (ctype_digit($search)) {
                    $builder->orWhere('ID_TR_PEMBELIAN_BAHAN', (int) $search)
                        ->orWhere('ID_JADWAL_COFFEESHOP', (int) $search);
                }
            });
        }

        if (! empty($filters['tanggal'])) {
            $query->whereDate('TGL_PEMBELIAN_BAHAN', $filters['tanggal']);
        }

        $tanggalDari = $filters['tanggal_dari'] ?? $filters['periode_dari'] ?? null;
        if ($tanggalDari !== null && $tanggalDari !== '') {
            $query->whereDate('TGL_PEMBELIAN_BAHAN', '>=', $tanggalDari);
        }

        $tanggalSampai = $filters['tanggal_sampai'] ?? $filters['periode_sampai'] ?? null;
        if ($tanggalSampai !== null && $tanggalSampai !== '') {
            $query->whereDate('TGL_PEMBELIAN_BAHAN', '<=', $tanggalSampai);
        }

        if (! empty($filters['periode']) && preg_match('/^\d{4}-\d{2}$/', (string) $filters['periode']) === 1) {
            [$tahun, $bulan] = explode('-', (string) $filters['periode']);

            $query->whereYear('TGL_PEMBELIAN_BAHAN', (int) $tahun)
                ->whereMonth('TGL_PEMBELIAN_BAHAN', (int) $bulan);
        }

        $bahanBakuId = $filters['ID_BAHAN_BAKU'] ?? $filters['id_bahan_baku'] ?? $filters['bahan_baku_id'] ?? null;
        if ($bahanBakuId !== null && $bahanBakuId !== '') {
            $query->whereHas('detailPembelian', function ($detailQuery) use ($bahanBakuId) {
                $detailQuery->where('ID_BAHAN_BAKU', (int) $bahanBakuId);
            });
        }

        $jadwalId = $filters['ID_JADWAL_COFFEESHOP'] ?? $filters['id_jadwal_coffeeshop'] ?? $filters['jadwal_id'] ?? null;
        if ($jadwalId !== null && $jadwalId !== '') {
            $query->where('ID_JADWAL_COFFEESHOP', (int) $jadwalId);
        }

        $sortBy = $filters['sort_by'] ?? 'TGL_PEMBELIAN_BAHAN';
        $sortDirection = strtolower((string) ($filters['sort_direction'] ?? 'desc')) === 'asc' ? 'asc' : 'desc';
        $allowedSorts = [
            'ID_TR_PEMBELIAN_BAHAN',
            'ID_JADWAL_COFFEESHOP',
            'TGL_PEMBELIAN_BAHAN',
            'TOTAL_PEMBELIAN',
        ];

        if (! in_array($sortBy, $allowedSorts, true)) {
            $sortBy = 'TGL_PEMBELIAN_BAHAN';
        }

        $query->orderBy($sortBy, $sortDirection)
            ->orderByDesc('ID_TR_PEMBELIAN_BAHAN');

        if ($paginate) {
            return $query->paginate($perPage);
        }

        return $query->get();
    }

    public function store(array $payload): TrPembelianBahanBaku
    {
        $detailPayloads = collect($payload['DETAIL_PEMBELIAN'] ?? []);

        return DB::transaction(function () use ($payload, $detailPayloads) {
            $transaksi = TrPembelianBahanBaku::create([
                'ID_JADWAL_COFFEESHOP' => $payload['ID_JADWAL_COFFEESHOP'] ?? null,
                'TGL_PEMBELIAN_BAHAN' => $payload['TGL_PEMBELIAN_BAHAN'],
                'TOTAL_PEMBELIAN' => $payload['TOTAL_PEMBELIAN'],
                'LINK_NOTA_PEMBELIAN' => $payload['LINK_NOTA_PEMBELIAN'] ?? null,
            ]);

            foreach ($detailPayloads as $detailPayload) {
                $bahanBaku = $this->resolveActiveBahanBaku((int) $detailPayload['ID_BAHAN_BAKU']);
                $normalizedDetailPayload = $this->normalizeDetailPayloadForStorage($detailPayload);
                $stokDelta = $this->resolveStockDeltaForPayload($bahanBaku, $normalizedDetailPayload);

                $transaksi->detailPembelian()->create([
                    'ID_BAHAN_BAKU' => $bahanBaku->ID_BAHAN_BAKU,
                    'JUMLAH_PEMBELIAN' => $normalizedDetailPayload['JUMLAH_PEMBELIAN'],
                    'SATUAN_PEMBELIAN_BAHAN_BAKU' => $normalizedDetailPayload['SATUAN_PEMBELIAN_BAHAN_BAKU'],
                    'HARGA_PEMBELIAN_BAHAN' => $normalizedDetailPayload['HARGA_PEMBELIAN_BAHAN'] ?? null,
                ]);

                $this->applyStockDelta($bahanBaku, $stokDelta, 'Detail pembelian melebihi stok minimum yang diizinkan.');
            }

            $this->syncLatestPurchasePricesForBahanIds($detailPayloads->pluck('ID_BAHAN_BAKU')->all());

            return $this->loadPembelian($transaksi->fresh());
        });
    }

    public function show(TrPembelianBahanBaku $trPembelianBahanBaku): TrPembelianBahanBaku
    {
        return $this->loadPembelian($trPembelianBahanBaku);
    }

    public function update(TrPembelianBahanBaku $trPembelianBahanBaku, array $payload): TrPembelianBahanBaku
    {
        $headerAttributes = collect($payload)
            ->except('DETAIL_PEMBELIAN')
            ->all();
        $detailPayloads = collect($payload['DETAIL_PEMBELIAN'] ?? []);

        return DB::transaction(function () use ($trPembelianBahanBaku, $payload, $headerAttributes, $detailPayloads) {
            $affectedBahanBakuIds = $trPembelianBahanBaku->detailPembelian()
                ->pluck('ID_BAHAN_BAKU')
                ->all();

            if ($headerAttributes !== []) {
                $trPembelianBahanBaku->update($headerAttributes);
            }

            if (array_key_exists('DETAIL_PEMBELIAN', $payload)) {
                $this->syncDetailPembelian($trPembelianBahanBaku, $detailPayloads);
            }

            $affectedBahanBakuIds = array_merge(
                $affectedBahanBakuIds,
                $trPembelianBahanBaku->detailPembelian()->pluck('ID_BAHAN_BAKU')->all(),
            );

            $this->syncLatestPurchasePricesForBahanIds($affectedBahanBakuIds);

            return $this->loadPembelian($trPembelianBahanBaku->fresh());
        });
    }

    public function destroy(TrPembelianBahanBaku $trPembelianBahanBaku): void
    {
        DB::transaction(function () use ($trPembelianBahanBaku): void {
            $details = $trPembelianBahanBaku->detailPembelian()
                ->with('bahanBaku')
                ->get();
            $affectedBahanBakuIds = $details
                ->pluck('ID_BAHAN_BAKU')
                ->all();

            foreach ($details as $detail) {
                $bahanBaku = $this->resolveDetailBahanBaku($detail);
                $stokDelta = $this->resolveStockDeltaForDetail($detail) * -1;

                $this->applyStockDelta(
                    $bahanBaku,
                    $stokDelta,
                    sprintf(
                        'Stok bahan "%s" tidak cukup untuk membatalkan transaksi pembelian ini.',
                        $bahanBaku->NAMA_BAHAN
                    )
                );
            }

            $trPembelianBahanBaku->detailPembelian()->delete();
            $trPembelianBahanBaku->delete();

            $this->syncLatestPurchasePricesForBahanIds($affectedBahanBakuIds);
        });
    }

    public function storeDetail(TrPembelianBahanBaku $trPembelianBahanBaku, array $payload, bool $syncLatestPrice = true): array
    {
        return DB::transaction(function () use ($trPembelianBahanBaku, $payload, $syncLatestPrice) {
            $bahanBaku = $this->resolveActiveBahanBaku((int) $payload['ID_BAHAN_BAKU']);
            $normalizedPayload = $this->normalizeDetailPayloadForStorage($payload);
            $stokDelta = $this->resolveStockDeltaForPayload($bahanBaku, $normalizedPayload);

            $detail = $trPembelianBahanBaku->detailPembelian()->create([
                'ID_BAHAN_BAKU' => $bahanBaku->ID_BAHAN_BAKU,
                'JUMLAH_PEMBELIAN' => $normalizedPayload['JUMLAH_PEMBELIAN'],
                'SATUAN_PEMBELIAN_BAHAN_BAKU' => $normalizedPayload['SATUAN_PEMBELIAN_BAHAN_BAKU'],
                'HARGA_PEMBELIAN_BAHAN' => $normalizedPayload['HARGA_PEMBELIAN_BAHAN'] ?? null,
            ]);

            $this->applyStockDelta($bahanBaku, $stokDelta, 'Detail pembelian melebihi stok minimum yang diizinkan.');

            if ($syncLatestPrice) {
                $this->syncLatestPurchasePricesForBahanIds([$bahanBaku->ID_BAHAN_BAKU]);
            }

            return [
                'detail' => $detail->fresh()->load(['transaksi', 'bahanBaku']),
                'transaksi' => $this->loadPembelian($trPembelianBahanBaku->fresh()),
            ];
        });
    }

    public function updateDetail(
        TrPembelianBahanBaku $trPembelianBahanBaku,
        DtPembelianBahanBaku $dtPembelianBahanBaku,
        array $payload,
        bool $syncLatestPrice = true
    ): array {
        return DB::transaction(function () use ($trPembelianBahanBaku, $dtPembelianBahanBaku, $payload, $syncLatestPrice) {
            $oldBahanBaku = $this->resolveDetailBahanBaku($dtPembelianBahanBaku);
            $newBahanBaku = array_key_exists('ID_BAHAN_BAKU', $payload)
                ? (
                    (int) $payload['ID_BAHAN_BAKU'] === (int) $oldBahanBaku->ID_BAHAN_BAKU
                        ? $oldBahanBaku
                        : $this->resolveActiveBahanBaku((int) $payload['ID_BAHAN_BAKU'])
                )
                : $oldBahanBaku;
            $newJumlah = (float) ($payload['JUMLAH_PEMBELIAN'] ?? $dtPembelianBahanBaku->JUMLAH_PEMBELIAN);
            $newSatuan = $payload['SATUAN_PEMBELIAN_BAHAN_BAKU'] ?? $dtPembelianBahanBaku->SATUAN_PEMBELIAN_BAHAN_BAKU;
            $newHarga = array_key_exists('HARGA_PEMBELIAN_BAHAN', $payload)
                ? $payload['HARGA_PEMBELIAN_BAHAN']
                : $dtPembelianBahanBaku->HARGA_PEMBELIAN_BAHAN;
            $normalizedNewDetail = $this->normalizeDetailAttributes(
                $newJumlah,
                $newSatuan,
                $newHarga !== null ? (float) $newHarga : null,
            );

            $oldStockDelta = $this->resolveStockDeltaForDetail($dtPembelianBahanBaku);
            $newStockDelta = $this->convertToStockUnit(
                $newBahanBaku,
                $normalizedNewDetail['quantity'],
                $normalizedNewDetail['unit'],
            );

            if ((int) $oldBahanBaku->ID_BAHAN_BAKU === (int) $newBahanBaku->ID_BAHAN_BAKU) {
                $this->applyStockDelta(
                    $newBahanBaku,
                    $newStockDelta - $oldStockDelta,
                    sprintf(
                        'Stok bahan "%s" tidak cukup untuk memperbarui detail pembelian.',
                        $newBahanBaku->NAMA_BAHAN
                    )
                );
            } else {
                $this->applyStockDelta(
                    $oldBahanBaku,
                    $oldStockDelta * -1,
                    sprintf(
                        'Stok bahan "%s" tidak cukup untuk mengubah bahan baku pada detail pembelian.',
                        $oldBahanBaku->NAMA_BAHAN
                    )
                );
                $this->applyStockDelta(
                    $newBahanBaku,
                    $newStockDelta,
                    sprintf(
                        'Stok bahan "%s" tidak cukup untuk memperbarui detail pembelian.',
                        $newBahanBaku->NAMA_BAHAN
                    )
                );
            }

            $dtPembelianBahanBaku->update([
                'ID_BAHAN_BAKU' => $newBahanBaku->ID_BAHAN_BAKU,
                'JUMLAH_PEMBELIAN' => $normalizedNewDetail['quantity'],
                'SATUAN_PEMBELIAN_BAHAN_BAKU' => $normalizedNewDetail['unit'],
                'HARGA_PEMBELIAN_BAHAN' => array_key_exists('HARGA_PEMBELIAN_BAHAN', $payload)
                    ? $normalizedNewDetail['price']
                    : $dtPembelianBahanBaku->HARGA_PEMBELIAN_BAHAN,
            ]);

            if ($syncLatestPrice) {
                $this->syncLatestPurchasePricesForBahanIds([
                    $oldBahanBaku->ID_BAHAN_BAKU,
                    $newBahanBaku->ID_BAHAN_BAKU,
                ]);
            }

            return [
                'detail' => $dtPembelianBahanBaku->fresh()->load(['transaksi', 'bahanBaku']),
                'transaksi' => $this->loadPembelian($trPembelianBahanBaku->fresh()),
            ];
        });
    }

    public function destroyDetail(
        TrPembelianBahanBaku $trPembelianBahanBaku,
        DtPembelianBahanBaku $dtPembelianBahanBaku,
        bool $syncLatestPrice = true
    ): TrPembelianBahanBaku {
        return DB::transaction(function () use ($trPembelianBahanBaku, $dtPembelianBahanBaku, $syncLatestPrice) {
            $bahanBaku = $this->resolveDetailBahanBaku($dtPembelianBahanBaku);
            $stokDelta = $this->resolveStockDeltaForDetail($dtPembelianBahanBaku) * -1;

            $this->applyStockDelta(
                $bahanBaku,
                $stokDelta,
                sprintf(
                    'Stok bahan "%s" tidak cukup untuk menghapus detail pembelian.',
                    $bahanBaku->NAMA_BAHAN
                )
            );

            $dtPembelianBahanBaku->delete();

            if ($syncLatestPrice) {
                $this->syncLatestPurchasePricesForBahanIds([$bahanBaku->ID_BAHAN_BAKU]);
            }

            return $this->loadPembelian($trPembelianBahanBaku->fresh());
        });
    }

    public function adjustStock(array $payload): Collection
    {
        $adjustments = collect($payload['PENYESUAIAN_STOK'] ?? []);

        return DB::transaction(function () use ($adjustments) {
            return $adjustments
                ->map(function (array $adjustment): array {
                    $bahanBaku = $this->resolveActiveBahanBaku((int) $adjustment['ID_BAHAN_BAKU']);
                    $this->normalizePersistedBahanBakuMeasurement($bahanBaku);
                    $stokAkhir = (float) $adjustment['KUANTITI_STOK_AKHIR'];
                    $stokSebelum = (float) ($bahanBaku->KUANTITI_STOK_BAHAN ?? 0);

                    $bahanBaku->update([
                        'KUANTITI_STOK_BAHAN' => $stokAkhir,
                    ]);

                    return [
                        'id_bahan_baku' => $bahanBaku->ID_BAHAN_BAKU,
                        'nama_bahan' => $bahanBaku->NAMA_BAHAN,
                        'stok_sebelum' => $stokSebelum,
                        'stok_akhir' => $stokAkhir,
                        'selisih_stok' => round($stokAkhir - $stokSebelum, 4),
                        'satuan_bahan_baku' => $bahanBaku->SATUAN_BAHAN_BAKU,
                    ];
                })
                ->values();
        });
    }

    public function detailMilikTransaksi(
        TrPembelianBahanBaku $trPembelianBahanBaku,
        DtPembelianBahanBaku $dtPembelianBahanBaku
    ): bool {
        return (int) $dtPembelianBahanBaku->ID_TR_PEMBELIAN_BAHAN === (int) $trPembelianBahanBaku->ID_TR_PEMBELIAN_BAHAN;
    }

    public function invalidDetailIds(TrPembelianBahanBaku $trPembelianBahanBaku, array $detailPayloads): array
    {
        $existingDetailIds = $trPembelianBahanBaku->detailPembelian()
            ->pluck('ID_DT_PEMBELIAN_BAHAN')
            ->map(fn ($id) => (int) $id)
            ->all();

        return collect($detailPayloads)
            ->pluck('ID_DT_PEMBELIAN_BAHAN')
            ->filter(fn ($id) => $id !== null && $id !== '')
            ->map(fn ($id) => (int) $id)
            ->reject(fn (int $id): bool => in_array($id, $existingDetailIds, true))
            ->unique()
            ->values()
            ->all();
    }

    public function hasDuplicateDetailIds(array $detailPayloads): bool
    {
        $incomingIds = collect($detailPayloads)
            ->pluck('ID_DT_PEMBELIAN_BAHAN')
            ->filter(fn ($id) => $id !== null && $id !== '')
            ->map(fn ($id) => (int) $id)
            ->values();

        return $incomingIds->count() !== $incomingIds->unique()->count();
    }

    public function hasDuplicateAdjustmentIds(array $adjustments): bool
    {
        $incomingIds = collect($adjustments)
            ->pluck('ID_BAHAN_BAKU')
            ->filter(fn ($id) => $id !== null && $id !== '')
            ->map(fn ($id) => (int) $id)
            ->values();

        return $incomingIds->count() !== $incomingIds->unique()->count();
    }

    public function normalizePembelianPayload(array $payload, bool $includeDetailIds = false): array
    {
        $normalized = $payload;

        $this->copyFirstAvailable($normalized, $payload, 'ID_JADWAL_COFFEESHOP', [
            'ID_JADWAL_COFFEESHOP',
            'id_jadwal_coffeeshop',
            'jadwal_id',
        ]);
        $this->copyFirstAvailable($normalized, $payload, 'TGL_PEMBELIAN_BAHAN', [
            'TGL_PEMBELIAN_BAHAN',
            'tgl_pembelian_bahan',
            'tanggal_pembelian',
            'tanggal',
        ]);
        $this->copyFirstAvailable($normalized, $payload, 'TOTAL_PEMBELIAN', [
            'TOTAL_PEMBELIAN',
            'total_pembelian',
            'totalPembelian',
            'total',
        ]);
        $this->copyFirstAvailable($normalized, $payload, 'LINK_NOTA_PEMBELIAN', [
            'LINK_NOTA_PEMBELIAN',
            'link_nota_pembelian',
            'linkNotaPembelian',
            'link_nota',
            'linkNota',
        ]);

        foreach (['DETAIL_PEMBELIAN', 'detail_pembelian', 'detailPembelian', 'details', 'detail'] as $detailKey) {
            if (! array_key_exists($detailKey, $payload)) {
                continue;
            }

            $details = is_array($payload[$detailKey]) ? $payload[$detailKey] : [];
            $normalized['DETAIL_PEMBELIAN'] = array_map(
                fn ($detail) => $this->normalizeDetailPayload(is_array($detail) ? $detail : [], $includeDetailIds),
                $details
            );
            break;
        }

        return $normalized;
    }

    public function normalizeDetailPayload(array $payload, bool $includeId = false): array
    {
        $normalized = $payload;

        if ($includeId) {
            $this->copyFirstAvailable($normalized, $payload, 'ID_DT_PEMBELIAN_BAHAN', [
                'ID_DT_PEMBELIAN_BAHAN',
                'id_dt_pembelian_bahan',
                'id_detail_pembelian',
                'detail_id',
                'id',
            ]);
        }

        $this->copyFirstAvailable($normalized, $payload, 'ID_BAHAN_BAKU', [
            'ID_BAHAN_BAKU',
            'id_bahan_baku',
            'bahan_baku_id',
        ]);
        $this->copyFirstAvailable($normalized, $payload, 'JUMLAH_PEMBELIAN', [
            'JUMLAH_PEMBELIAN',
            'jumlah_pembelian',
            'jumlahPembelian',
            'jumlah',
            'qty',
        ]);
        $this->copyFirstAvailable($normalized, $payload, 'SATUAN_PEMBELIAN_BAHAN_BAKU', [
            'SATUAN_PEMBELIAN_BAHAN_BAKU',
            'satuan_pembelian_bahan_baku',
            'satuanPembelianBahanBaku',
            'satuan_pembelian',
            'satuan',
        ]);
        $this->copyFirstAvailable($normalized, $payload, 'HARGA_PEMBELIAN_BAHAN', [
            'HARGA_PEMBELIAN_BAHAN',
            'harga_pembelian_bahan',
            'hargaPembelianBahan',
            'harga_pembelian',
            'hargaPembelian',
            'harga',
        ]);

        return $normalized;
    }

    public function normalizeAdjustmentPayload(array $payload): array
    {
        $normalized = $payload;

        foreach (['PENYESUAIAN_STOK', 'penyesuaian_stok', 'penyesuaianStok', 'items', 'data'] as $adjustmentKey) {
            if (! array_key_exists($adjustmentKey, $payload)) {
                continue;
            }

            $items = is_array($payload[$adjustmentKey]) ? $payload[$adjustmentKey] : [];
            $normalized['PENYESUAIAN_STOK'] = array_map(
                fn ($item) => $this->normalizeSingleAdjustmentPayload(is_array($item) ? $item : []),
                $items
            );

            return $normalized;
        }

        return [
            'PENYESUAIAN_STOK' => [
                $this->normalizeSingleAdjustmentPayload($payload),
            ],
        ];
    }

    protected function loadPembelian(TrPembelianBahanBaku $trPembelianBahanBaku): TrPembelianBahanBaku
    {
        return $trPembelianBahanBaku->load([
            'jadwalCoffeeshop',
            'detailPembelian' => fn ($detailQuery) => $detailQuery
                ->with('bahanBaku')
                ->orderBy('ID_DT_PEMBELIAN_BAHAN'),
        ]);
    }

    protected function syncDetailPembelian(TrPembelianBahanBaku $trPembelianBahanBaku, Collection $detailPayloads): void
    {
        $existingDetails = $trPembelianBahanBaku->detailPembelian()
            ->with('bahanBaku')
            ->get()
            ->keyBy(fn (DtPembelianBahanBaku $detail) => (int) $detail->ID_DT_PEMBELIAN_BAHAN);

        $retainedIds = [];

        foreach ($detailPayloads as $detailPayload) {
            $detailId = $detailPayload['ID_DT_PEMBELIAN_BAHAN'] ?? null;

            if ($detailId !== null && $detailId !== '') {
                $existingDetail = $existingDetails->get((int) $detailId);

                if ($existingDetail !== null) {
                    $this->updateDetail($trPembelianBahanBaku, $existingDetail, $detailPayload, false);
                    $retainedIds[] = (int) $existingDetail->ID_DT_PEMBELIAN_BAHAN;
                }

                continue;
            }

            $newDetail = $this->storeDetail($trPembelianBahanBaku, $detailPayload, false)['detail'];
            $retainedIds[] = (int) $newDetail->ID_DT_PEMBELIAN_BAHAN;
        }

        $detailsToDelete = $trPembelianBahanBaku->detailPembelian()
            ->with('bahanBaku')
            ->when(
                $retainedIds !== [],
                fn ($query) => $query->whereNotIn('ID_DT_PEMBELIAN_BAHAN', $retainedIds)
            )
            ->get();

        foreach ($detailsToDelete as $detailToDelete) {
            $this->destroyDetail($trPembelianBahanBaku, $detailToDelete, false);
        }
    }

    protected function syncLatestPurchasePricesForBahanIds(array $bahanBakuIds): void
    {
        $normalizedIds = collect($bahanBakuIds)
            ->filter(fn ($id) => $id !== null && $id !== '')
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values();

        if ($normalizedIds->isEmpty()) {
            return;
        }

        $bahanBakus = MstBahanBaku::query()
            ->whereIn('ID_BAHAN_BAKU', $normalizedIds->all())
            ->get()
            ->keyBy(fn (MstBahanBaku $bahanBaku) => (int) $bahanBaku->ID_BAHAN_BAKU);

        foreach ($normalizedIds as $bahanBakuId) {
            $bahanBaku = $bahanBakus->get($bahanBakuId);

            if (! $bahanBaku instanceof MstBahanBaku) {
                continue;
            }

            $this->normalizePersistedBahanBakuMeasurement($bahanBaku);

            $latestPurchase = DtPembelianBahanBaku::query()
                ->join(
                    'tr_pembelian_bahan_baku',
                    'tr_pembelian_bahan_baku.ID_TR_PEMBELIAN_BAHAN',
                    '=',
                    'dt_pembelian_bahan_baku.ID_TR_PEMBELIAN_BAHAN'
                )
                ->where('dt_pembelian_bahan_baku.ID_BAHAN_BAKU', $bahanBakuId)
                ->whereNotNull('dt_pembelian_bahan_baku.HARGA_PEMBELIAN_BAHAN')
                ->orderByDesc('tr_pembelian_bahan_baku.TGL_PEMBELIAN_BAHAN')
                ->orderByDesc('dt_pembelian_bahan_baku.ID_TR_PEMBELIAN_BAHAN')
                ->orderByDesc('dt_pembelian_bahan_baku.ID_DT_PEMBELIAN_BAHAN')
                ->first([
                    'dt_pembelian_bahan_baku.HARGA_PEMBELIAN_BAHAN as harga_pembelian_bahan',
                    'dt_pembelian_bahan_baku.SATUAN_PEMBELIAN_BAHAN_BAKU as satuan_pembelian_bahan_baku',
                ]);

            if ($latestPurchase === null || $latestPurchase->harga_pembelian_bahan === null) {
                continue;
            }

            $bahanBaku->update([
                'HARGA_BELI' => $this->normalizeUnitPrice(
                    (float) $latestPurchase->harga_pembelian_bahan,
                    $latestPurchase->satuan_pembelian_bahan_baku,
                ),
            ]);
        }
    }

    protected function resolveDetailBahanBaku(DtPembelianBahanBaku $detail): MstBahanBaku
    {
        $detail->loadMissing('bahanBaku');

        if (! $detail->bahanBaku instanceof MstBahanBaku) {
            throw ValidationException::withMessages([
                'DETAIL_PEMBELIAN' => ['Bahan baku pada detail pembelian tidak ditemukan.'],
            ]);
        }

        return $detail->bahanBaku;
    }

    protected function resolveActiveBahanBaku(int $bahanBakuId): MstBahanBaku
    {
        $bahanBaku = MstBahanBaku::query()->find($bahanBakuId);

        if (! $bahanBaku instanceof MstBahanBaku || (bool) $bahanBaku->IS_DELETE) {
            throw ValidationException::withMessages([
                'DETAIL_PEMBELIAN' => ['Bahan baku yang dipilih tidak tersedia.'],
            ]);
        }

        return $bahanBaku;
    }

    protected function resolveStockDeltaForDetail(DtPembelianBahanBaku $dtPembelianBahanBaku): float
    {
        $bahanBaku = $this->resolveDetailBahanBaku($dtPembelianBahanBaku);

        return $this->convertToStockUnit(
            $bahanBaku,
            (float) $dtPembelianBahanBaku->JUMLAH_PEMBELIAN,
            $dtPembelianBahanBaku->SATUAN_PEMBELIAN_BAHAN_BAKU,
        );
    }

    protected function resolveStockDeltaForPayload(MstBahanBaku $bahanBaku, array $payload): float
    {
        return $this->convertToStockUnit(
            $bahanBaku,
            (float) $payload['JUMLAH_PEMBELIAN'],
            $payload['SATUAN_PEMBELIAN_BAHAN_BAKU'],
        );
    }

    protected function convertToStockUnit(MstBahanBaku $bahanBaku, float $quantity, ?string $purchaseUnit): float
    {
        $stockUnit = $bahanBaku->SATUAN_BAHAN_BAKU;

        try {
            return $this->convertMeasurement($quantity, $purchaseUnit, $stockUnit);
        } catch (InvalidArgumentException) {
            throw ValidationException::withMessages([
                'DETAIL_PEMBELIAN' => [
                    sprintf(
                        'Satuan pembelian "%s" tidak kompatibel dengan satuan stok "%s" untuk bahan "%s".',
                        $purchaseUnit,
                        $stockUnit,
                        $bahanBaku->NAMA_BAHAN
                    ),
                ],
            ]);
        }
    }

    protected function applyStockDelta(MstBahanBaku $bahanBaku, float $delta, string $errorMessage): void
    {
        if (abs($delta) < 0.0000001) {
            return;
        }

        $stokSaatIni = (float) ($bahanBaku->KUANTITI_STOK_BAHAN ?? 0);
        $stokBaru = round($stokSaatIni + $delta, 4);

        if ($stokBaru < 0) {
            throw ValidationException::withMessages([
                'stok_bahan' => [$errorMessage],
            ]);
        }

        $bahanBaku->update([
            'KUANTITI_STOK_BAHAN' => $stokBaru,
        ]);
    }

    protected function normalizeDetailPayloadForStorage(array $payload): array
    {
        $normalized = $payload;
        $normalizedDetail = $this->normalizeDetailAttributes(
            (float) $payload['JUMLAH_PEMBELIAN'],
            $payload['SATUAN_PEMBELIAN_BAHAN_BAKU'],
            array_key_exists('HARGA_PEMBELIAN_BAHAN', $payload) && $payload['HARGA_PEMBELIAN_BAHAN'] !== null
                ? (float) $payload['HARGA_PEMBELIAN_BAHAN']
                : null,
        );

        $normalized['JUMLAH_PEMBELIAN'] = $normalizedDetail['quantity'];
        $normalized['SATUAN_PEMBELIAN_BAHAN_BAKU'] = $normalizedDetail['unit'];

        if (array_key_exists('price', $normalizedDetail)) {
            $normalized['HARGA_PEMBELIAN_BAHAN'] = $normalizedDetail['price'];
        }

        return $normalized;
    }

    protected function normalizeDetailAttributes(float $quantity, ?string $unit, ?float $price = null): array
    {
        $normalizedMeasurement = $this->normalizeMeasurement($quantity, $unit);

        $normalized = [
            'quantity' => $normalizedMeasurement['quantity'],
            'unit' => $normalizedMeasurement['unit'],
        ];

        if ($price !== null) {
            $normalized['price'] = $this->normalizeUnitPrice($price, $unit);
        }

        return $normalized;
    }

    protected function normalizePersistedBahanBakuMeasurement(MstBahanBaku $bahanBaku): void
    {
        $normalizedMeasurement = $this->normalizeMeasurement(
            (float) ($bahanBaku->KUANTITI_STOK_BAHAN ?? 0),
            $bahanBaku->SATUAN_BAHAN_BAKU,
        );

        if (
            round((float) ($bahanBaku->KUANTITI_STOK_BAHAN ?? 0), 4) === $normalizedMeasurement['quantity']
            && (string) ($bahanBaku->SATUAN_BAHAN_BAKU ?? '') === $normalizedMeasurement['unit']
        ) {
            return;
        }

        $bahanBaku->fill([
            'KUANTITI_STOK_BAHAN' => $normalizedMeasurement['quantity'],
            'SATUAN_BAHAN_BAKU' => $normalizedMeasurement['unit'],
        ]);
        $bahanBaku->save();
    }

    protected function normalizeSingleAdjustmentPayload(array $payload): array
    {
        $normalized = $payload;

        $this->copyFirstAvailable($normalized, $payload, 'ID_BAHAN_BAKU', [
            'ID_BAHAN_BAKU',
            'id_bahan_baku',
            'bahan_baku_id',
        ]);
        $this->copyFirstAvailable($normalized, $payload, 'KUANTITI_STOK_AKHIR', [
            'KUANTITI_STOK_AKHIR',
            'kuantiti_stok_akhir',
            'stok_akhir',
            'stokAkhir',
            'kuantiti_stok_bahan',
            'kuantitiStokBahan',
        ]);

        return $normalized;
    }

    protected function copyFirstAvailable(array &$target, array $source, string $targetKey, array $candidateKeys): void
    {
        foreach ($candidateKeys as $candidateKey) {
            if (! array_key_exists($candidateKey, $source)) {
                continue;
            }

            $target[$targetKey] = $source[$candidateKey];

            return;
        }
    }

    protected function measurementMeta(?string $unit): array
    {
        $normalizedUnit = strtolower(trim((string) $unit));

        $unitMap = [
            'kg' => ['base_unit' => 'gram', 'multiplier' => 1000.0],
            'kilogram' => ['base_unit' => 'gram', 'multiplier' => 1000.0],
            'g' => ['base_unit' => 'gram', 'multiplier' => 1.0],
            'gr' => ['base_unit' => 'gram', 'multiplier' => 1.0],
            'gram' => ['base_unit' => 'gram', 'multiplier' => 1.0],
            'ons' => ['base_unit' => 'gram', 'multiplier' => 100.0],
            'l' => ['base_unit' => 'ml', 'multiplier' => 1000.0],
            'lt' => ['base_unit' => 'ml', 'multiplier' => 1000.0],
            'liter' => ['base_unit' => 'ml', 'multiplier' => 1000.0],
            'ml' => ['base_unit' => 'ml', 'multiplier' => 1.0],
            'mililiter' => ['base_unit' => 'ml', 'multiplier' => 1.0],
            'milliliter' => ['base_unit' => 'ml', 'multiplier' => 1.0],
            'pcs' => ['base_unit' => 'pcs', 'multiplier' => 1.0],
            'pc' => ['base_unit' => 'pcs', 'multiplier' => 1.0],
            'buah' => ['base_unit' => 'pcs', 'multiplier' => 1.0],
            'unit' => ['base_unit' => 'pcs', 'multiplier' => 1.0],
        ];

        return $unitMap[$normalizedUnit] ?? [
            'base_unit' => $normalizedUnit,
            'multiplier' => 1.0,
        ];
    }

    protected function normalizeMeasurement(float $quantity, ?string $unit): array
    {
        $meta = $this->measurementMeta($unit);

        return [
            'quantity' => round($quantity * $meta['multiplier'], 4),
            'unit' => $meta['base_unit'],
        ];
    }

    protected function normalizeUnitPrice(float $price, ?string $unit): float
    {
        $meta = $this->measurementMeta($unit);

        return round($price / $meta['multiplier'], 4);
    }

    protected function convertMeasurement(float $quantity, ?string $fromUnit, ?string $toUnit): float
    {
        $fromMeta = $this->measurementMeta($fromUnit);
        $toMeta = $this->measurementMeta($toUnit);

        if ($fromMeta['base_unit'] !== $toMeta['base_unit']) {
            throw new InvalidArgumentException('Measurement units are not compatible.');
        }

        return round(($quantity * $fromMeta['multiplier']) / $toMeta['multiplier'], 4);
    }
}
