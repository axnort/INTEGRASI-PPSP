<?php

namespace App\Services\Coffeeshop;

use App\Models\MstBahanBaku;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

class BahanBakuService
{
    public function list(?string $search = null, bool $paginate = true, int $perPage = 10): LengthAwarePaginator|Collection
    {
        $query = MstBahanBaku::query()
            ->where(function ($builder) {
                $builder->where('IS_DELETE', false)
                    ->orWhereNull('IS_DELETE');
            });

        if (is_string($search) && trim($search) !== '') {
            $keyword = trim($search);

            $query->where(function ($builder) use ($keyword) {
                $builder->where('NAMA_BAHAN', 'like', "%{$keyword}%")
                    ->orWhere('SATUAN_BAHAN_BAKU', 'like', "%{$keyword}%");

                if (ctype_digit($keyword)) {
                    $builder->orWhere('ID_BAHAN_BAKU', (int) $keyword);
                }
            });
        }

        $query->orderBy('NAMA_BAHAN')
            ->orderBy('ID_BAHAN_BAKU');

        if ($paginate) {
            return $query->paginate($perPage);
        }

        return $query->get();
    }

    public function store(array $payload): MstBahanBaku
    {
        $normalizedStock = $this->normalizeStockAttributes(
            (float) $payload['kuantiti_stok_bahan'],
            $payload['satuan_bahan_baku'],
            (float) ($payload['harga_beli'] ?? 0),
        );

        return MstBahanBaku::query()->create([
            'NAMA_BAHAN' => $payload['nama_bahan'],
            'KUANTITI_STOK_BAHAN' => $normalizedStock['quantity'],
            'HARGA_BELI' => $normalizedStock['price'],
            'SATUAN_BAHAN_BAKU' => $normalizedStock['unit'],
            'IS_DELETE' => false,
        ]);
    }

    public function show(MstBahanBaku $bahanBaku): ?MstBahanBaku
    {
        return $this->ensureActive($bahanBaku);
    }

    public function update(MstBahanBaku $bahanBaku, array $payload): ?MstBahanBaku
    {
        $bahanBaku = $this->ensureActive($bahanBaku);

        if (! $bahanBaku instanceof MstBahanBaku) {
            return null;
        }

        $attributes = [
            'NAMA_BAHAN' => $payload['nama_bahan'] ?? $bahanBaku->NAMA_BAHAN,
        ];

        if (
            array_key_exists('kuantiti_stok_bahan', $payload)
            || array_key_exists('satuan_bahan_baku', $payload)
            || array_key_exists('harga_beli', $payload)
        ) {
            $normalizedStock = $this->normalizeStockAttributes(
                (float) ($payload['kuantiti_stok_bahan'] ?? $bahanBaku->KUANTITI_STOK_BAHAN),
                $payload['satuan_bahan_baku'] ?? $bahanBaku->SATUAN_BAHAN_BAKU,
                (float) ($payload['harga_beli'] ?? $bahanBaku->HARGA_BELI),
            );

            $attributes['KUANTITI_STOK_BAHAN'] = $normalizedStock['quantity'];
            $attributes['HARGA_BELI'] = $normalizedStock['price'];
            $attributes['SATUAN_BAHAN_BAKU'] = $normalizedStock['unit'];
        }

        $bahanBaku->fill($attributes);
        $bahanBaku->save();

        return $bahanBaku->fresh();
    }

    public function destroy(MstBahanBaku $bahanBaku): bool
    {
        $bahanBaku = $this->ensureActive($bahanBaku);

        if (! $bahanBaku instanceof MstBahanBaku) {
            return false;
        }

        $bahanBaku->fill([
            'IS_DELETE' => true,
        ]);
        $bahanBaku->save();

        return true;
    }

    protected function ensureActive(MstBahanBaku $bahanBaku): ?MstBahanBaku
    {
        if ((bool) $bahanBaku->IS_DELETE) {
            return null;
        }

        return $bahanBaku;
    }

    protected function normalizeStockAttributes(float $quantity, ?string $unit, float $price): array
    {
        $normalizedMeasurement = $this->normalizeMeasurement($quantity, $unit);

        return [
            'quantity' => $normalizedMeasurement['quantity'],
            'unit' => $normalizedMeasurement['unit'],
            'price' => $this->normalizeUnitPrice($price, $unit),
        ];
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
}
