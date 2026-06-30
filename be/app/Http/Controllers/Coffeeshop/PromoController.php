<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Requests\Coffeeshop\PromoKindRequest;
use App\Http\Requests\Coffeeshop\StorePromoRequest;
use App\Http\Requests\Coffeeshop\UpdatePromoRequest;
use App\Models\Diskon;
use App\Models\DtPromo;
use App\Models\MenuCoffeeshop;
use App\Models\Promo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class PromoController extends Controller
{
    private function normalizeDateTime(?string $value, bool $endOfDay = false): ?string
    {
        if ($value === null || trim($value) === '') {
            return null;
        }

        $date = Carbon::parse($value);

        return ($endOfDay ? $date->endOfDay() : $date->startOfDay())->format('Y-m-d H:i:s');
    }

    private function syncExpiredStatuses(): void
    {
        $today = Carbon::today()->toDateString();

        // 1. Deactivate Promos outside active period (before start or after end date)
        Promo::query()
            ->where(function ($query) use ($today) {
                $query->whereDate('TGL_SELESAI_PROMO', '<', $today)
                      ->orWhereDate('TGL_MULAI_PROMO', '>', $today);
            })
            ->where('STATUS_PROMO', '!=', 'Nonaktif')
            ->update([
                'STATUS_PROMO' => 'Nonaktif',
            ]);

        // 2. Activate Promos within active period
        Promo::query()
            ->whereDate('TGL_MULAI_PROMO', '<=', $today)
            ->whereDate('TGL_SELESAI_PROMO', '>=', $today)
            ->where('STATUS_PROMO', '!=', 'Aktif')
            ->update([
                'STATUS_PROMO' => 'Aktif',
            ]);

        // 3. Deactivate Discounts outside active period
        Diskon::query()
            ->where(function ($query) use ($today) {
                $query->whereDate('TGL_SELESAI_DISKON', '<', $today)
                      ->orWhereDate('TGL_MULAI_DISKON', '>', $today);
            })
            ->where('STATUS_DISKON', '!=', 'Nonaktif')
            ->update([
                'STATUS_DISKON' => 'Nonaktif',
            ]);

        // 4. Activate Discounts within active period
        Diskon::query()
            ->whereDate('TGL_MULAI_DISKON', '<=', $today)
            ->whereDate('TGL_SELESAI_DISKON', '>=', $today)
            ->where('STATUS_DISKON', '!=', 'Aktif')
            ->update([
                'STATUS_DISKON' => 'Aktif',
            ]);
    }

    private function mapBundlingPromo(Promo $promo): array
    {
        $detailRows = $promo->detailPromo;
        $menuIds = $detailRows
            ->pluck('ID_MENU_COFFEESHOP')
            ->filter()
            ->map(fn ($value) => (int) $value)
            ->values()
            ->all();
        $photo = $promo->LINK_GAMBAR_PROMO
            ?? optional($detailRows->first()?->menu)->LINK_FOTO_MENU;

        return [
            'id' => (int) $promo->ID_PROMO,
            'jenis' => 'bundling',
            'namaPromo' => $promo->NAMA_PROMO,
            'hargaPromo' => (float) ($promo->HARGA_PROMO ?? 0),
            'hargaNormal' => (float) $detailRows->sum('SUBTOTAL_PROMO'),
            'persenDiskon' => null,
            'status' => $promo->STATUS_PROMO,
            'tanggalMulai' => optional($promo->TGL_MULAI_PROMO)?->format('Y-m-d'),
            'tanggalSelesai' => optional($promo->TGL_SELESAI_PROMO)?->format('Y-m-d'),
            'menuIds' => $menuIds,
            'foto' => $photo,
        ];
    }

    private function mapDiskon(Diskon $diskon): array
    {
        return [
            'id' => (int) $diskon->ID_DISKON,
            'jenis' => 'diskon',
            'namaPromo' => $diskon->NAMA_DISKON,
            'hargaPromo' => null,
            'hargaNormal' => null,
            'persenDiskon' => (float) ($diskon->PERSEN_DISKON ?? 0),
            'status' => $diskon->STATUS_DISKON,
            'tanggalMulai' => optional($diskon->TGL_MULAI_DISKON)?->format('Y-m-d'),
            'tanggalSelesai' => optional($diskon->TGL_SELESAI_DISKON)?->format('Y-m-d'),
            'menuIds' => [],
            'foto' => null,
        ];
    }

    private function syncPromoDetails(Promo $promo, array $menuIds): void
    {
        DtPromo::query()->where('ID_PROMO', $promo->ID_PROMO)->delete();

        if ($menuIds === []) {
            return;
        }

        $nextDetailId = (int) (DtPromo::query()->max('ID_DT_PROMO') ?? 0) + 1;
        $menuPriceMap = MenuCoffeeshop::query()
            ->whereIn('ID_MENU_COFFEESHOP', $menuIds)
            ->pluck('HARGA_JUAL_MENU', 'ID_MENU_COFFEESHOP');

        foreach ($menuIds as $menuId) {
            DtPromo::create([
                'ID_DT_PROMO' => $nextDetailId++,
                'ID_PROMO' => $promo->ID_PROMO,
                'ID_MENU_COFFEESHOP' => $menuId,
                'SUBTOTAL_PROMO' => (float) ($menuPriceMap[$menuId] ?? 0),
            ]);
        }
    }

    public function index(PromoKindRequest $request)
    {
        $this->syncExpiredStatuses();
        $jenis = $request->validated('jenis');

        $bundlingPromos = Promo::with(['detailPromo.menu'])
            ->orderByDesc('ID_PROMO')
            ->get()
            ->map(fn (Promo $promo) => $this->mapBundlingPromo($promo));
        $diskonPromos = Diskon::query()
            ->orderByDesc('ID_DISKON')
            ->get()
            ->map(fn (Diskon $diskon) => $this->mapDiskon($diskon));

        if ($jenis === 'bundling') {
            return $this->success(
                $bundlingPromos->values(),
                'Data promo bundling berhasil ditampilkan',
            );
        }

        if ($jenis === 'diskon') {
            return $this->success(
                $diskonPromos->values(),
                'Data promo diskon berhasil ditampilkan',
            );
        }

        $merged = $bundlingPromos
            ->concat($diskonPromos)
            ->sortByDesc(fn (array $row) => sprintf(
                '%s-%09d',
                $row['tanggalMulai'] ?? '0000-00-00',
                (int) ($row['id'] ?? 0),
            ))
            ->values();

        return $this->success($merged, 'Data promo berhasil ditampilkan');
    }

    public function store(StorePromoRequest $request)
    {
        $jenis = $request->input('jenis', 'bundling');
        $validated = $request->validated();

        if ($jenis === 'diskon') {
            $diskon = Diskon::create([
                'NAMA_DISKON' => $validated['namaPromo'],
                'PERSEN_DISKON' => $validated['persenDiskon'],
                'STATUS_DISKON' => $validated['status'] ?? 'Aktif',
                'TGL_MULAI_DISKON' => $this->normalizeDateTime($validated['tanggalMulai']),
                'TGL_SELESAI_DISKON' => $this->normalizeDateTime($validated['tanggalSelesai'], true),
            ]);

            $this->syncExpiredStatuses();
            $diskon->refresh();

            return $this->success(
                $this->mapDiskon($diskon),
                'Promo diskon berhasil ditambahkan',
                201,
            );
        }

        $promo = DB::transaction(function () use ($validated) {
            $promo = Promo::create([
                'NAMA_PROMO' => $validated['namaPromo'],
                'HARGA_PROMO' => $validated['hargaPromo'],
                'LINK_GAMBAR_PROMO' => $validated['foto'] ?? null,
                'STATUS_PROMO' => $validated['status'] ?? 'Aktif',
                'TGL_MULAI_PROMO' => $this->normalizeDateTime($validated['tanggalMulai']),
                'TGL_SELESAI_PROMO' => $this->normalizeDateTime($validated['tanggalSelesai'], true),
            ]);

            $this->syncPromoDetails($promo, $validated['menuIds']);

            return $promo;
        });

        $this->syncExpiredStatuses();
        $promo->refresh();
        $promo->load(['detailPromo.menu']);

        return $this->success(
            $this->mapBundlingPromo($promo),
            'Promo bundling berhasil ditambahkan',
            201,
        );
    }

    public function show(PromoKindRequest $request, $id)
    {
        $this->syncExpiredStatuses();
        $jenis = $request->validated('jenis');

        if ($jenis === 'diskon') {
            $diskon = Diskon::find($id);

            if (!$diskon) {
                return $this->notFound('Diskon tidak ditemukan');
            }

            return $this->success(
                $this->mapDiskon($diskon),
                'Detail promo diskon berhasil diambil',
            );
        }

        $promo = Promo::with(['detailPromo.menu'])->find($id);

        if (!$promo && $jenis === null) {
            $diskon = Diskon::find($id);

            if ($diskon) {
                return $this->success(
                    $this->mapDiskon($diskon),
                    'Detail promo diskon berhasil diambil',
                );
            }
        }

        if (!$promo) {
            return $this->notFound('Promo tidak ditemukan');
        }

        return $this->success(
            $this->mapBundlingPromo($promo),
            'Detail promo bundling berhasil diambil',
        );
    }

    public function update(UpdatePromoRequest $request, $id)
    {
        $jenis = $request->input('jenis', $request->query('jenis', 'bundling'));
        $validated = $request->validated();

        if ($jenis === 'diskon') {
            $diskon = Diskon::find($id);

            if (!$diskon) {
                return $this->notFound('Diskon tidak ditemukan');
            }

            $diskon->update([
                'NAMA_DISKON' => $validated['namaPromo'],
                'PERSEN_DISKON' => $validated['persenDiskon'],
                'STATUS_DISKON' => $validated['status'] ?? 'Aktif',
                'TGL_MULAI_DISKON' => $this->normalizeDateTime($validated['tanggalMulai']),
                'TGL_SELESAI_DISKON' => $this->normalizeDateTime($validated['tanggalSelesai'], true),
            ]);

            $this->syncExpiredStatuses();
            $diskon->refresh();

            return $this->success(
                $this->mapDiskon($diskon),
                'Promo diskon berhasil diperbarui',
            );
        }

        $promo = Promo::find($id);

        if (!$promo) {
            return $this->notFound('Promo tidak ditemukan');
        }

        DB::transaction(function () use ($promo, $validated): void {
            $promo->update([
                'NAMA_PROMO' => $validated['namaPromo'],
                'HARGA_PROMO' => $validated['hargaPromo'],
                'LINK_GAMBAR_PROMO' => $validated['foto'] ?? null,
                'STATUS_PROMO' => $validated['status'] ?? 'Aktif',
                'TGL_MULAI_PROMO' => $this->normalizeDateTime($validated['tanggalMulai']),
                'TGL_SELESAI_PROMO' => $this->normalizeDateTime($validated['tanggalSelesai'], true),
            ]);

            $this->syncPromoDetails($promo, $validated['menuIds']);
        });

        $this->syncExpiredStatuses();
        $promo->refresh();
        $promo->load(['detailPromo.menu']);

        return $this->success(
            $this->mapBundlingPromo($promo),
            'Promo bundling berhasil diperbarui',
        );
    }

    public function destroy(PromoKindRequest $request, $id)
    {
        $jenis = $request->validated('jenis');

        if ($jenis === 'diskon') {
            $diskon = Diskon::find($id);

            if (!$diskon) {
                return $this->notFound('Diskon tidak ditemukan');
            }

            $diskon->delete();

            return $this->success(null, 'Promo diskon berhasil dihapus');
        }

        $promo = Promo::find($id);

        if (!$promo && $jenis === null) {
            $diskon = Diskon::find($id);

            if ($diskon) {
                $diskon->delete();

                return $this->success(null, 'Promo diskon berhasil dihapus');
            }
        }

        if (!$promo) {
            return $this->notFound('Promo tidak ditemukan');
        }

        DB::transaction(function () use ($promo): void {
            DtPromo::where('ID_PROMO', $promo->ID_PROMO)->delete();
            $promo->delete();
        });

        return $this->success(null, 'Promo bundling berhasil dihapus');
    }
}
