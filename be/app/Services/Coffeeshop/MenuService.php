<?php

namespace App\Services\Coffeeshop;

use App\Models\DtResep;
use App\Models\MenuCoffeeshop;
use App\Models\MstBahanBaku;
use InvalidArgumentException;

class MenuService
{
    public function syncStoredHpp(MenuCoffeeshop $menuCoffeeshop): MenuCoffeeshop
    {
        $calculation = $this->calculateHpp($menuCoffeeshop);

        $menuCoffeeshop->HARGA_POKOK_MENU = $calculation['hpp'];
        $menuCoffeeshop->save();

        return $menuCoffeeshop->fresh();
    }

    public function calculateHpp(MenuCoffeeshop $menuCoffeeshop): array
    {
        $menuCoffeeshop->loadMissing('resep.bahanBaku');

        $detailBahan = [];
        $catatan = [];
        $totalHpp = 0.0;

        foreach ($menuCoffeeshop->resep as $resep) {
            $detailPerhitungan = $this->calculateRecipeItemCost($resep);

            if ($detailPerhitungan === null) {
                $catatan[] = sprintf(
                    'Bahan baku untuk resep ID %s tidak ditemukan.',
                    $resep->ID_DT_RESEP
                );
                continue;
            }

            if (($detailPerhitungan['valid'] ?? false) !== true) {
                $catatan[] = $detailPerhitungan['catatan'];
                continue;
            }

            unset($detailPerhitungan['valid'], $detailPerhitungan['catatan']);

            $detailBahan[] = $detailPerhitungan;
            $totalHpp += $detailPerhitungan['SUBTOTAL_HPP'];
        }

        if ($detailBahan === []) {
            if ($menuCoffeeshop->resep->isEmpty()) {
                $catatan[] = 'Menu belum memiliki data resep.';

                return [
                    'hpp' => 0.0,
                    'sumber_hpp' => 'resep',
                    'detail_bahan' => [],
                    'catatan' => array_values(array_unique($catatan)),
                ];
            }

            return [
                'hpp' => (float) ($menuCoffeeshop->HARGA_POKOK_MENU ?? 0),
                'sumber_hpp' => 'tersimpan',
                'detail_bahan' => [],
                'catatan' => array_values(array_unique($catatan)),
            ];
        }

        return [
            'hpp' => round($totalHpp, 2),
            'sumber_hpp' => 'resep',
            'detail_bahan' => $detailBahan,
            'catatan' => array_values(array_unique($catatan)),
        ];
    }

    public function calculateAvailableProduction(MenuCoffeeshop $menuCoffeeshop): array
    {
        $menuCoffeeshop->loadMissing('resep.bahanBaku');

        $detailBahan = [];
        $catatan = [];
        $maxMenuDapatDibuat = null;
        $bahanPembatas = null;

        foreach ($menuCoffeeshop->resep as $resep) {
            $detailKetersediaan = $this->calculateRecipeAvailability($resep);

            if ($detailKetersediaan === null) {
                $catatan[] = sprintf(
                    'Bahan baku untuk resep ID %s tidak ditemukan.',
                    $resep->ID_DT_RESEP
                );
                continue;
            }

            if (($detailKetersediaan['valid'] ?? false) !== true) {
                $catatan[] = $detailKetersediaan['catatan'];
                continue;
            }

            unset($detailKetersediaan['valid'], $detailKetersediaan['catatan']);

            $detailBahan[] = $detailKetersediaan;

            $kapasitasBahan = (int) ($detailKetersediaan['MAX_MENU_DAPAT_DIBUAT'] ?? 0);

            if ($maxMenuDapatDibuat === null || $kapasitasBahan < $maxMenuDapatDibuat) {
                $maxMenuDapatDibuat = $kapasitasBahan;
                $bahanPembatas = [
                    'ID_BAHAN_BAKU' => $detailKetersediaan['ID_BAHAN_BAKU'],
                    'NAMA_BAHAN' => $detailKetersediaan['NAMA_BAHAN'],
                    'MAX_MENU_DAPAT_DIBUAT' => $kapasitasBahan,
                    'SATUAN_BAHAN_BAKU' => $detailKetersediaan['SATUAN_BAHAN_BAKU'],
                    'KONSUMSI_PER_MENU_DALAM_SATUAN_STOK' => $detailKetersediaan['KONSUMSI_PER_MENU_DALAM_SATUAN_STOK'],
                ];
            }
        }

        if ($detailBahan === []) {
            if ($menuCoffeeshop->resep->isEmpty()) {
                $catatan[] = 'Menu belum memiliki data resep.';
            }

            return [
                'stok_prediksi_hari_ini' => 0,
                'detail_bahan' => [],
                'bahan_pembatas' => null,
                'catatan' => array_values(array_unique($catatan)),
                'calculation_scope' => 'per-menu-independent',
            ];
        }

        return [
            'stok_prediksi_hari_ini' => max(0, (int) ($maxMenuDapatDibuat ?? 0)),
            'detail_bahan' => $detailBahan,
            'bahan_pembatas' => $bahanPembatas,
            'catatan' => array_values(array_unique($catatan)),
            'calculation_scope' => 'per-menu-independent',
        ];
    }

    protected function calculateRecipeItemCost(DtResep $resep): ?array
    {
        $bahanBaku = $resep->bahanBaku;

        if (! $bahanBaku instanceof MstBahanBaku) {
            return null;
        }

        $quantityResep = $this->normalizeMeasurement(
            (float) ($resep->KUANTITI_BAHAN_RESEP ?? 0),
            $resep->SATUAN_BAHAN_RESEP
        );
        $quantityBahan = $this->normalizeMeasurement(
            (float) ($bahanBaku->KUANTITI_STOK_BAHAN ?? 0),
            $bahanBaku->SATUAN_BAHAN_BAKU
        );

        if ($quantityBahan['quantity'] <= 0) {
            return [
                'valid' => false,
                'catatan' => sprintf(
                    'Kuantiti stok bahan "%s" harus lebih dari 0 agar HPP bisa dihitung.',
                    $bahanBaku->NAMA_BAHAN
                ),
            ];
        }

        if ($quantityResep['base_unit'] !== $quantityBahan['base_unit']) {
            return [
                'valid' => false,
                'catatan' => sprintf(
                    'Satuan resep "%s" untuk bahan "%s" tidak kompatibel dengan satuan stok "%s".',
                    $resep->SATUAN_BAHAN_RESEP,
                    $bahanBaku->NAMA_BAHAN,
                    $bahanBaku->SATUAN_BAHAN_BAKU
                ),
            ];
        }

        $hargaPerSatuanDasar = $this->normalizeUnitPrice(
            (float) ($bahanBaku->HARGA_BELI ?? 0),
            $bahanBaku->SATUAN_BAHAN_BAKU,
        );
        $subtotalHpp = round($hargaPerSatuanDasar * $quantityResep['quantity'], 2);

        return [
            'valid' => true,
            'ID_DT_RESEP' => $resep->ID_DT_RESEP,
            'ID_BAHAN_BAKU' => $bahanBaku->ID_BAHAN_BAKU,
            'NAMA_BAHAN' => $bahanBaku->NAMA_BAHAN,
            'KUANTITI_BAHAN_RESEP' => $resep->KUANTITI_BAHAN_RESEP,
            'SATUAN_BAHAN_RESEP' => $resep->SATUAN_BAHAN_RESEP,
            'KUANTITI_STOK_BAHAN' => $bahanBaku->KUANTITI_STOK_BAHAN,
            'SATUAN_BAHAN_BAKU' => $bahanBaku->SATUAN_BAHAN_BAKU,
            'HARGA_BELI_BAHAN' => $bahanBaku->HARGA_BELI,
            'HARGA_PER_SATUAN_DASAR' => round($hargaPerSatuanDasar, 2),
            'SATUAN_DASAR' => $quantityResep['base_unit'],
            'SUBTOTAL_HPP' => $subtotalHpp,
        ];
    }

    protected function calculateRecipeAvailability(DtResep $resep): ?array
    {
        $bahanBaku = $resep->bahanBaku;

        if (! $bahanBaku instanceof MstBahanBaku) {
            return null;
        }

        $stokBahanSaatIni = round((float) ($bahanBaku->KUANTITI_STOK_BAHAN ?? 0), 4);
        $quantityResep = round((float) ($resep->KUANTITI_BAHAN_RESEP ?? 0), 4);

        if ($quantityResep <= 0) {
            return [
                'valid' => false,
                'catatan' => sprintf(
                    'Kuantiti resep untuk bahan "%s" harus lebih dari 0.',
                    $bahanBaku->NAMA_BAHAN
                ),
            ];
        }

        try {
            $konsumsiPerMenuDalamSatuanStok = $this->convertMeasurement(
                $quantityResep,
                $resep->SATUAN_BAHAN_RESEP,
                $bahanBaku->SATUAN_BAHAN_BAKU,
            );
        } catch (InvalidArgumentException) {
            return [
                'valid' => false,
                'catatan' => sprintf(
                    'Satuan resep "%s" untuk bahan "%s" tidak kompatibel dengan satuan stok "%s".',
                    $resep->SATUAN_BAHAN_RESEP,
                    $bahanBaku->NAMA_BAHAN,
                    $bahanBaku->SATUAN_BAHAN_BAKU
                ),
            ];
        }

        if ($konsumsiPerMenuDalamSatuanStok <= 0) {
            return [
                'valid' => false,
                'catatan' => sprintf(
                    'Konsumsi bahan "%s" per menu harus lebih dari 0.',
                    $bahanBaku->NAMA_BAHAN
                ),
            ];
        }

        $maxMenuDapatDibuat = (int) floor(max(0, $stokBahanSaatIni) / $konsumsiPerMenuDalamSatuanStok);
        $sisaBahanSetelahProduksiMaksimal = round(
            max(0, $stokBahanSaatIni - ($maxMenuDapatDibuat * $konsumsiPerMenuDalamSatuanStok)),
            4
        );

        return [
            'valid' => true,
            'ID_DT_RESEP' => $resep->ID_DT_RESEP,
            'ID_BAHAN_BAKU' => $bahanBaku->ID_BAHAN_BAKU,
            'NAMA_BAHAN' => $bahanBaku->NAMA_BAHAN,
            'KUANTITI_BAHAN_RESEP' => $resep->KUANTITI_BAHAN_RESEP,
            'SATUAN_BAHAN_RESEP' => $resep->SATUAN_BAHAN_RESEP,
            'KUANTITI_STOK_BAHAN' => $stokBahanSaatIni,
            'SATUAN_BAHAN_BAKU' => $bahanBaku->SATUAN_BAHAN_BAKU,
            'KONSUMSI_PER_MENU_DALAM_SATUAN_STOK' => round($konsumsiPerMenuDalamSatuanStok, 4),
            'MAX_MENU_DAPAT_DIBUAT' => $maxMenuDapatDibuat,
            'SISA_BAHAN_SETELAH_PRODUKSI_MAKSIMAL' => $sisaBahanSetelahProduksiMaksimal,
        ];
    }

    protected function normalizeMeasurement(float $quantity, ?string $unit): array
    {
        $measurement = $this->normalizeMeasurementUnit($quantity, $unit);

        return [
            'quantity' => $measurement['quantity'],
            'base_unit' => $measurement['unit'],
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

    protected function normalizeMeasurementUnit(float $quantity, ?string $unit): array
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
