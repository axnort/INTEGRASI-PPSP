<?php

namespace App\Services\Coffeeshop;

use App\Models\Diskon;
use App\Models\DtPenjualan;
use App\Models\DtPromo;
use App\Models\DtResep;
use App\Models\KeranjangCoffeeshop;
use App\Models\MenuCoffeeshop;
use App\Models\MstBahanBaku;
use App\Models\Promo;
use App\Models\StokMenu;
use App\Models\TrPenjualanCoffeeshop;
use Carbon\CarbonImmutable;
use DateTimeInterface;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PenjualanService
{
    private const DETAIL_STATUS_QUEUED = 'queued';
    private const DETAIL_STATUS_PROCESSING = 'processing';
    private const DETAIL_STATUS_COMPLETED = 'completed';
    private const PRE_ORDER_MINIMUM_SUBTOTAL = 200000;
    private const PRE_ORDER_MIN_DAYS_AHEAD = 1;
    private const PRE_ORDER_MAX_DAYS_AHEAD = 30;
    private const PAYMENT_PROOF_DIRECTORY = 'payment-proofs';

    public function createSession(array $payload): array
    {
        $today = now()->toDateString();

        $transaksi = TrPenjualanCoffeeshop::create([
            'ID_JADWAL_COFFEESHOP' => null,
            'TGL_TR_PENJUALAN' => $today,
            'TGL_PEMESANAN' => $today,
            'NAMA_PEMBELI' => $payload['NAMA_PEMBELI'] ?? null,
            'JENIS_PENJUALAN' => $payload['JENIS_PENJUALAN'] ?? 'dine in',
            'METODE_BAYAR' => $payload['METODE_BAYAR'] ?? null,
            'ALAMAT_PEMBELI' => $payload['ALAMAT_PEMBELI'] ?? null,
            'DP_PENJUALAN' => 0,
            'BUKTI_DP' => null,
            'BUKTI_LUNAS' => null,
            'TOTAL_PENJUALAN' => 0,
            'POTONGAN_DISKON' => 0,
            'SESSION_TOKEN' => Str::lower((string) Str::uuid()),
            'STATUS_TR_PENJUALAN' => 'draft',
        ]);

        return $this->formatTransaction($transaksi);
    }

    public function resolveAccessibleTransaction(string $sessionToken, bool $mustBeDraft = false): TrPenjualanCoffeeshop
    {
        $transaksi = $this->findTransactionBySessionToken($sessionToken);

        if (! $transaksi instanceof TrPenjualanCoffeeshop) {
            $this->throwException('Session pelanggan tidak ditemukan.', 404);
        }

        $this->ensureSessionAccessible($transaksi, $mustBeDraft);

        return $transaksi;
    }

    public function menuData(
        TrPenjualanCoffeeshop $transaksi,
        ?string $search = null,
        bool $availableOnly = true
    ): array {
        $cartItems = $transaksi->keranjang()->get()->keyBy('ID_MENU_COFFEESHOP');
        $menus = MenuCoffeeshop::query()
            ->notDeleted()
            ->with('detailPromo.promo')
            ->when(filled($search), function ($builder) use ($search) {
                $builder->where('NAMA_MENU_COFFEESHOP', 'like', '%' . trim((string) $search) . '%');
            })
            ->orderBy('NAMA_MENU_COFFEESHOP')
            ->get();
        $availableStockByMenuId = $this->getAvailableStockByMenuIds(
            $menus->pluck('ID_MENU_COFFEESHOP')->map(fn ($menuId): int => (int) $menuId)->all(),
        );

        $menus = $menus
            ->map(function (MenuCoffeeshop $menu) use ($cartItems, $availableStockByMenuId): array {
                $pricing = $this->resolveMenuPricing($menu);
                $stokTersedia = $availableStockByMenuId[(int) $menu->ID_MENU_COFFEESHOP] ?? 0;
                $qtyInCart = (int) optional($cartItems->get($menu->ID_MENU_COFFEESHOP))->JML_ITEM_KERANJANG;

                return [
                    'ID_MENU_COFFEESHOP' => (int) $menu->ID_MENU_COFFEESHOP,
                    'NAMA_MENU_COFFEESHOP' => $menu->NAMA_MENU_COFFEESHOP,
                    'KATEGORI_MENU' => $menu->KATEGORI_MENU,
                    'LINK_FOTO_MENU' => $menu->LINK_FOTO_MENU,
                    'HARGA_JUAL_MENU' => $pricing['base_price'],
                    'HARGA_FINAL' => $pricing['final_price'],
                    'POTONGAN_PROMO' => $pricing['discount_value'],
                    'PROMO' => $pricing['promo'],
                    'STOK_TERSEDIA' => $stokTersedia,
                    'QTY_DI_CART' => $qtyInCart,
                ];
            });

        if ($availableOnly) {
            $menus = $menus->filter(fn (array $menu): bool => $menu['STOK_TERSEDIA'] > 0)->values();
        }

        return [
            'transaksi' => $this->formatTransaction($transaksi),
            'menu' => $menus->values()->all(),
        ];
    }

    public function addToCart(
        TrPenjualanCoffeeshop $transaksi,
        int $menuId,
        int $jumlahItem
    ): array {
        $menu = MenuCoffeeshop::query()
            ->notDeleted()
            ->with('detailPromo.promo')
            ->find($menuId);

        if (! $menu instanceof MenuCoffeeshop) {
            $this->throwException('Menu tidak ditemukan.', 404);
        }

        $itemKeranjang = $transaksi->keranjang()
            ->where('ID_MENU_COFFEESHOP', $menu->ID_MENU_COFFEESHOP)
            ->first();

        $qtySekarang = (int) ($itemKeranjang->JML_ITEM_KERANJANG ?? 0);
        $qtyBaru = $qtySekarang + $jumlahItem;
        $stokTersedia = $this->getAvailableStockForMenu((int) $menu->ID_MENU_COFFEESHOP);

        if ($stokTersedia <= 0) {
            $this->throwException('Menu sedang habis.', 409);
        }

        if ($qtyBaru > $stokTersedia) {
            $this->throwException('Jumlah item melebihi stok yang tersedia.', 409, [
                'stok_tersedia' => $stokTersedia,
                'qty_diminta' => $qtyBaru,
            ]);
        }

        $pricing = $this->resolveMenuPricing($menu);
        $subtotal = round($pricing['final_price'] * $qtyBaru, 2);

        DB::transaction(function () use ($transaksi, $menu, $itemKeranjang, $qtyBaru, $subtotal): void {
            if ($itemKeranjang instanceof KeranjangCoffeeshop) {
                $itemKeranjang->update([
                    'JML_ITEM_KERANJANG' => $qtyBaru,
                    'SUBTOTAL_KERANJANG' => $subtotal,
                ]);

                return;
            }

            $transaksi->keranjang()->create([
                'ID_MENU_COFFEESHOP' => $menu->ID_MENU_COFFEESHOP,
                'JML_ITEM_KERANJANG' => $qtyBaru,
                'SUBTOTAL_KERANJANG' => $subtotal,
            ]);
        });

        return $this->buildCartSummary($transaksi->fresh(), true);
    }

    public function cartSummary(TrPenjualanCoffeeshop $transaksi, bool $syncToTransaction = false): array
    {
        return $this->buildCartSummary($transaksi, $syncToTransaction);
    }

    public function customerPromoData(TrPenjualanCoffeeshop $transaksi): array
    {
        $cartSummary = $this->buildCartSummary($transaksi);
        $cartItems = collect($cartSummary['items'] ?? []);
        $subtotal = round((float) ($cartSummary['summary']['total_pembayaran'] ?? 0), 2);
        $quantityMap = $this->buildCartQuantityMap($cartItems);

        $bundlingPromos = $this->getActiveBundlingPromos()
            ->map(function (Promo $promo) use ($quantityMap): array {
                return $this->evaluateBundlingPromoOption($promo, $quantityMap);
            });

        $diskonPromos = $this->getActiveDiskonPromos()
            ->map(function (Diskon $diskon) use ($subtotal): array {
                return $this->evaluateDiskonPromoOption($diskon, $subtotal);
            });

        return [
            'transaksi' => $this->formatTransaction($transaksi),
            'promos' => $bundlingPromos
                ->concat($diskonPromos)
                ->sortByDesc(function (array $promo): string {
                    return sprintf(
                        '%s-%012.2f-%09d',
                        $promo['eligible'] ? '1' : '0',
                        (float) ($promo['discountAmount'] ?? 0),
                        (int) ($promo['id'] ?? 0),
                    );
                })
                ->values()
                ->all(),
            'summary' => [
                'total_item' => (int) ($cartSummary['summary']['total_item'] ?? 0),
                'subtotal' => $subtotal,
            ],
        ];
    }

    public function updateCartItem(
        TrPenjualanCoffeeshop $transaksi,
        KeranjangCoffeeshop $keranjangCoffeeshop,
        int $jumlahItem
    ): array {
        $this->ensureCartItemBelongsToTransaction($transaksi, $keranjangCoffeeshop);

        $menu = $keranjangCoffeeshop->menu()->with('detailPromo.promo')->first();

        if (! $menu instanceof MenuCoffeeshop) {
            $this->throwException('Menu pada item keranjang tidak ditemukan.', 404);
        }

        $stokTersedia = $this->getAvailableStockForMenu((int) $menu->ID_MENU_COFFEESHOP);

        if ($jumlahItem > $stokTersedia) {
            $this->throwException('Jumlah item melebihi stok yang tersedia.', 409, [
                'stok_tersedia' => $stokTersedia,
                'qty_diminta' => $jumlahItem,
            ]);
        }

        $pricing = $this->resolveMenuPricing($menu);
        $keranjangCoffeeshop->update([
            'JML_ITEM_KERANJANG' => $jumlahItem,
            'SUBTOTAL_KERANJANG' => round($pricing['final_price'] * $jumlahItem, 2),
        ]);

        return $this->buildCartSummary($transaksi->fresh(), true);
    }

    public function removeCartItem(
        TrPenjualanCoffeeshop $transaksi,
        KeranjangCoffeeshop $keranjangCoffeeshop
    ): array {
        $this->ensureCartItemBelongsToTransaction($transaksi, $keranjangCoffeeshop);

        $keranjangCoffeeshop->delete();

        return $this->buildCartSummary($transaksi->fresh(), true);
    }

    public function checkout(TrPenjualanCoffeeshop $transaksi, array $payload): array
    {
        if (! $transaksi->keranjang()->exists()) {
            $this->throwException('Keranjang masih kosong.', 422);
        }

        return DB::transaction(function () use ($transaksi, $payload): array {
            $today = now()->toDateString();
            $resolvedOrderType = $this->normalizeCashierOrderType(
                $payload['JENIS_PENJUALAN'] ?? $transaksi->JENIS_PENJUALAN ?? 'dine in',
            );
            $scheduledOrderDate = $this->resolveScheduledOrderDate(
                $resolvedOrderType,
                $payload,
                $transaksi,
                true,
            );
            $lockedTransaksi = TrPenjualanCoffeeshop::query()
                ->where('ID_TR_PENJUALAN', $transaksi->ID_TR_PENJUALAN)
                ->lockForUpdate()
                ->first();

            if (! $lockedTransaksi instanceof TrPenjualanCoffeeshop) {
                $this->throwException('Session pelanggan tidak ditemukan.', 404);
            }

            if ($lockedTransaksi->STATUS_TR_PENJUALAN !== 'draft') {
                $this->throwException('Transaksi ini sudah tidak bisa di-checkout lagi.', 409);
            }

            $cartItems = $lockedTransaksi->keranjang()
                ->with('menu.detailPromo.promo')
                ->orderBy('ID_KERANJANG')
                ->get();

            if ($cartItems->isEmpty()) {
                $this->throwException('Keranjang masih kosong.', 422);
            }

            $detailItems = [];
            $subtotalSebelumPromo = 0.0;
            $selectedPromoKind = Str::lower(trim((string) ($payload['PROMO_JENIS'] ?? '')));
            $selectedPromoId = isset($payload['PROMO_ID']) ? (int) $payload['PROMO_ID'] : null;

            $lockedTransaksi->detailPenjualan()->delete();

            foreach ($cartItems as $cartItem) {
                $menu = $cartItem->menu;

                if (! $menu instanceof MenuCoffeeshop) {
                    $this->throwException('Ada menu di keranjang yang sudah tidak tersedia.', 409);
                }

                $stokRecord = StokMenu::query()
                    ->where('ID_MENU_COFFEESHOP', $menu->ID_MENU_COFFEESHOP)
                    ->whereDate('TGL_STOK_MENU', '<=', $today)
                    ->orderByDesc('TGL_STOK_MENU')
                    ->orderByDesc('ID_STOK_MENU')
                    ->lockForUpdate()
                    ->first();

                $stokTersedia = (int) ($stokRecord->JML_STOK_MENU ?? 0);
                $stokTerpesanPending = $this->getReservedPendingQuantityForMenu(
                    (int) $menu->ID_MENU_COFFEESHOP,
                    null,
                    true,
                );
                $stokTersediaUntukCheckout = max(0, $stokTersedia - $stokTerpesanPending);
                $qty = (int) $cartItem->JML_ITEM_KERANJANG;

                if ($qty <= 0) {
                    $this->throwException('Ada item keranjang dengan jumlah tidak valid.', 409);
                }

                if ($stokTersediaUntukCheckout < $qty) {
                    $this->throwException(
                        sprintf('Stok menu "%s" tidak mencukupi.', $menu->NAMA_MENU_COFFEESHOP),
                        409,
                        [
                            'stok_tersedia' => $stokTersediaUntukCheckout,
                            'qty_diminta' => $qty,
                        ],
                    );
                }

                $pricing = $this->resolveMenuPricing($menu);
                $lineSubtotal = round($pricing['final_price'] * $qty, 2);

                DtPenjualan::create([
                    'ID_TR_PENJUALAN' => $lockedTransaksi->ID_TR_PENJUALAN,
                    'ID_MENU_COFFEESHOP' => $menu->ID_MENU_COFFEESHOP,
                    'ID_PROMO' => $pricing['promo_id'],
                    'JML_ITEM_PENJUALAN' => $qty,
                    'SUBTOTAL_PENJUALAN' => $lineSubtotal,
                    'DETAIL_STATUS' => self::DETAIL_STATUS_QUEUED,
                ]);

                $subtotalSebelumPromo += $lineSubtotal;

                $detailItems[] = [
                    'ID_MENU_COFFEESHOP' => (int) $menu->ID_MENU_COFFEESHOP,
                    'NAMA_MENU_COFFEESHOP' => $menu->NAMA_MENU_COFFEESHOP,
                    'JML_ITEM_PENJUALAN' => $qty,
                    'HARGA_SATUAN' => $pricing['final_price'],
                    'SUBTOTAL_PENJUALAN' => $lineSubtotal,
                    'ID_PROMO' => $pricing['promo_id'],
                    'PROMO' => $pricing['promo'],
                ];
            }

            if (
                $resolvedOrderType === 'pre order'
                && round($subtotalSebelumPromo, 2) < self::PRE_ORDER_MINIMUM_SUBTOTAL
            ) {
                $this->throwException('Pre order hanya bisa dipilih jika subtotal pesanan sebelum diskon minimal Rp200.000.', 422, [
                    'subtotal_sebelum_diskon' => round($subtotalSebelumPromo, 2),
                    'minimal_subtotal' => self::PRE_ORDER_MINIMUM_SUBTOTAL,
                ]);
            }

            $promoSelection = $this->resolveSelectedCustomerPromo(
                $cartItems,
                round($subtotalSebelumPromo, 2),
                $selectedPromoKind,
                $selectedPromoId,
                true,
            );
            $potonganDiskon = round((float) ($promoSelection['discountAmount'] ?? 0), 2);
            $totalPenjualan = round(max(0, $subtotalSebelumPromo - $potonganDiskon), 2);
            $appliedPromo = $promoSelection['promo'];

            $lockedTransaksi->update([
                'TGL_TR_PENJUALAN' => $today,
                'TGL_PEMESANAN' => $scheduledOrderDate,
                'NAMA_PEMBELI' => $payload['NAMA_PEMBELI'] ?? $lockedTransaksi->NAMA_PEMBELI,
                'JENIS_PENJUALAN' => $resolvedOrderType,
                'ID_DISKON' => $appliedPromo !== null && ($appliedPromo['jenis'] ?? null) === 'diskon'
                    ? (int) ($appliedPromo['id'] ?? 0)
                    : null,
                'METODE_BAYAR' => null,
                'ALAMAT_PEMBELI' => $payload['ALAMAT_PEMBELI'] ?? $lockedTransaksi->ALAMAT_PEMBELI,
                'DP_PENJUALAN' => (float) ($payload['DP_PENJUALAN'] ?? $lockedTransaksi->DP_PENJUALAN ?? 0),
                'TOTAL_PENJUALAN' => round($totalPenjualan, 2),
                'POTONGAN_DISKON' => round($potonganDiskon, 2),
                'STATUS_TR_PENJUALAN' => 'pending',
            ]);

            $lockedTransaksi->keranjang()->delete();

            return [
                'transaksi' => $this->formatTransaction($lockedTransaksi->fresh()),
                'detail_penjualan' => $detailItems,
                'promo' => $appliedPromo,
                'summary' => [
                    'total_item' => array_sum(array_column($detailItems, 'JML_ITEM_PENJUALAN')),
                    'subtotal' => round($subtotalSebelumPromo, 2),
                    'potongan_diskon' => round($potonganDiskon, 2),
                    'total_pembayaran' => round($totalPenjualan, 2),
                ],
            ];
        });
    }

    public function customerOrderStatus(string $sessionToken): array
    {
        $transaksi = $this->findTransactionBySessionToken($sessionToken);

        if (! $transaksi instanceof TrPenjualanCoffeeshop) {
            $this->throwException('Session pelanggan tidak ditemukan.', 404);
        }

        if ($this->isDraftSessionExpired($transaksi)) {
            $transaksi->update([
                'STATUS_TR_PENJUALAN' => 'expired',
            ]);
            $transaksi->refresh();
        }

        if (! $transaksi->detailPenjualan()->exists()) {
            return $this->buildCartSummary($transaksi);
        }

        $transaksi->loadMissing('detailPenjualan.menu');

        $detailItems = $transaksi->detailPenjualan
            ->sortBy('ID_DT_PENJUALAN')
            ->map(fn (DtPenjualan $detail): array => $this->formatCashierOrderItem($detail))
            ->values()
            ->all();

        return [
            'transaksi' => $this->formatTransaction($transaksi),
            'detail_penjualan' => $detailItems,
            'summary' => [
                'total_item' => array_sum(array_column($detailItems, 'JML_ITEM_PENJUALAN')),
                'potongan_diskon' => round((float) ($transaksi->POTONGAN_DISKON ?? 0), 2),
                'total_pembayaran' => round((float) ($transaksi->TOTAL_PENJUALAN ?? 0), 2),
            ],
        ];
    }

    public function listCashierOrders(
        ?string $search = null,
        ?string $status = null,
        ?string $orderType = null
    ): array {
        $normalizedSearch = trim((string) $search);
        $normalizedStatus = Str::lower(trim((string) $status));
        $normalizedOrderType = $this->normalizeCashierOrderType($orderType, '');

        $query = TrPenjualanCoffeeshop::query()
            ->with('detailPenjualan.menu')
            ->where('STATUS_TR_PENJUALAN', '!=', 'draft')
            ->when($normalizedStatus !== '' && $normalizedStatus !== 'all', function ($builder) use ($normalizedStatus) {
                $builder->where('STATUS_TR_PENJUALAN', $normalizedStatus);
            })
            ->when($normalizedOrderType !== '' && $normalizedOrderType !== 'all', function ($builder) use ($normalizedOrderType) {
                $builder->whereRaw(
                    "LOWER(REPLACE(REPLACE(COALESCE(JENIS_PENJUALAN, ''), '_', ' '), '-', ' ')) = ?",
                    [$normalizedOrderType],
                );
            })
            ->when($normalizedSearch !== '', function ($builder) use ($normalizedSearch) {
                $keyword = '%' . $normalizedSearch . '%';

                $builder->where(function ($nestedBuilder) use ($keyword) {
                    $nestedBuilder
                        ->where('NAMA_PEMBELI', 'like', $keyword)
                        ->orWhere('METODE_BAYAR', 'like', $keyword)
                        ->orWhere('ALAMAT_PEMBELI', 'like', $keyword)
                        ->orWhere('STATUS_TR_PENJUALAN', 'like', $keyword)
                        ->orWhereRaw('CAST(ID_TR_PENJUALAN AS CHAR) like ?', [$keyword])
                        ->orWhereHas('detailPenjualan.menu', function ($menuBuilder) use ($keyword) {
                            $menuBuilder
                                ->where('NAMA_MENU_COFFEESHOP', 'like', $keyword)
                                ->orWhere('KATEGORI_MENU', 'like', $keyword);
                        });
                });
            })
            ->orderByDesc('TGL_PEMESANAN')
            ->orderByDesc('ID_TR_PENJUALAN');

        $orders = $query->get();
        $statusKeys = [
            'pending',
            'verified',
            'rejected',
            'pending_dp_confirmation',
            'paid_dp',
            'processing',
            'awaiting_full_payment',
            'pending_full_confirmation',
            'full_payment_confirmed',
            'ready',
            'paid',
            'done',
            'expired',
        ];

        return [
            'orders' => $orders
                ->map(fn (TrPenjualanCoffeeshop $transaksi): array => $this->formatCashierOrder($transaksi))
                ->values()
                ->all(),
            'summary' => [
                'total_order' => $orders->count(),
                'total_nominal' => round(
                    $orders->sum(fn (TrPenjualanCoffeeshop $transaksi): float => (float) ($transaksi->TOTAL_PENJUALAN ?? 0)),
                    2,
                ),
                'status_summary' => collect($statusKeys)
                    ->mapWithKeys(fn (string $key): array => [$key => 0])
                    ->merge(
                        $orders->groupBy(fn (TrPenjualanCoffeeshop $transaksi): string => (string) $transaksi->STATUS_TR_PENJUALAN)
                            ->map(fn ($group): int => $group->count()),
                    )
                    ->all(),
            ],
        ];
    }

    public function showCashierOrder(TrPenjualanCoffeeshop $transaksi): array
    {
        $this->ensureCashierOrderAccessible($transaksi);

        return $this->formatCashierOrder($transaksi->loadMissing('detailPenjualan.menu'));
    }

    public function listStationOrders(
        string $station,
        ?string $search = null,
        ?string $status = null,
        ?string $orderType = null
    ): array {
        $normalizedStation = $this->normalizeStationKey($station);

        if ($normalizedStation === '') {
            $this->throwException('Stasiun operasional tidak valid.', 422);
        }

        $normalizedSearch = trim((string) $search);
        $normalizedStatus = Str::lower(trim((string) $status));
        $normalizedOrderType = $this->normalizeCashierOrderType($orderType, '');

        $query = TrPenjualanCoffeeshop::query()
            ->with('detailPenjualan.menu')
            ->where('STATUS_TR_PENJUALAN', '!=', 'draft')
            ->whereHas('detailPenjualan.menu', function ($builder) use ($normalizedStation) {
                $this->applyStationMenuCategoryFilter($builder, $normalizedStation);
            })
            ->when($normalizedOrderType !== '' && $normalizedOrderType !== 'all', function ($builder) use ($normalizedOrderType) {
                $builder->whereRaw(
                    "LOWER(REPLACE(REPLACE(COALESCE(JENIS_PENJUALAN, ''), '_', ' '), '-', ' ')) = ?",
                    [$normalizedOrderType],
                );
            })
            ->when($normalizedSearch !== '', function ($builder) use ($normalizedSearch, $normalizedStation) {
                $keyword = '%' . $normalizedSearch . '%';

                $builder->where(function ($nestedBuilder) use ($keyword, $normalizedStation) {
                    $nestedBuilder
                        ->where('NAMA_PEMBELI', 'like', $keyword)
                        ->orWhere('METODE_BAYAR', 'like', $keyword)
                        ->orWhere('ALAMAT_PEMBELI', 'like', $keyword)
                        ->orWhere('STATUS_TR_PENJUALAN', 'like', $keyword)
                        ->orWhereRaw('CAST(ID_TR_PENJUALAN AS CHAR) like ?', [$keyword])
                        ->orWhereHas('detailPenjualan.menu', function ($menuBuilder) use ($keyword, $normalizedStation) {
                            $this->applyStationMenuCategoryFilter($menuBuilder, $normalizedStation);
                            $menuBuilder->where(function ($menuSearchBuilder) use ($keyword) {
                                $menuSearchBuilder
                                    ->where('NAMA_MENU_COFFEESHOP', 'like', $keyword)
                                    ->orWhere('KATEGORI_MENU', 'like', $keyword);
                            });
                        });
                });
            })
            ->orderByDesc('TGL_PEMESANAN')
            ->orderByDesc('ID_TR_PENJUALAN');

        $stationOrders = $query->get()
            ->map(fn (TrPenjualanCoffeeshop $transaksi): array => $this->formatStationOrder($transaksi, $normalizedStation))
            ->filter(fn (array $order): bool => $order['detail_penjualan'] !== [] && ! empty($order['STATUS_TR_PENJUALAN']))
            ->values();

        $orders = $normalizedStatus !== '' && $normalizedStatus !== 'all'
            ? $stationOrders
                ->filter(fn (array $order): bool => ($order['STATUS_TR_PENJUALAN'] ?? '') === $normalizedStatus)
                ->values()
            : $stationOrders;

        return [
            'orders' => $orders->all(),
            'summary' => [
                'total_order' => $orders->count(),
                'total_nominal' => round(
                    $orders->sum(fn (array $order): float => (float) ($order['TOTAL_PENJUALAN'] ?? 0)),
                    2,
                ),
                'status_summary' => [
                    'paid' => $stationOrders->where('STATUS_TR_PENJUALAN', 'paid')->count(),
                    'paid_dp' => $stationOrders->where('STATUS_TR_PENJUALAN', 'paid_dp')->count(),
                    'processing' => $stationOrders->where('STATUS_TR_PENJUALAN', 'processing')->count(),
                    'awaiting_full_payment' => $stationOrders->where('STATUS_TR_PENJUALAN', 'awaiting_full_payment')->count(),
                    'ready' => $stationOrders->where('STATUS_TR_PENJUALAN', 'ready')->count(),
                    'done' => $stationOrders->where('STATUS_TR_PENJUALAN', 'done')->count(),
                ],
            ],
        ];
    }

    public function updateStationOrderStatus(
        TrPenjualanCoffeeshop $transaksi,
        string $station,
        string $nextStatus
    ): array {
        $normalizedStation = $this->normalizeStationKey($station);
        $normalizedNextStatus = Str::lower(trim($nextStatus));

        if ($normalizedStation === '') {
            $this->throwException('Stasiun operasional tidak valid.', 422);
        }

        return DB::transaction(function () use ($transaksi, $normalizedStation, $normalizedNextStatus): array {
            $lockedTransaksi = TrPenjualanCoffeeshop::query()
                ->where('ID_TR_PENJUALAN', $transaksi->ID_TR_PENJUALAN)
                ->lockForUpdate()
                ->first();

            if (! $lockedTransaksi instanceof TrPenjualanCoffeeshop) {
                $this->throwException('Pesanan tidak ditemukan.', 404);
            }

            $this->ensureCashierOrderAccessible($lockedTransaksi);

            $formattedOrder = $this->formatStationOrder(
                $lockedTransaksi->loadMissing('detailPenjualan.menu'),
                $normalizedStation,
            );

            if ($formattedOrder['detail_penjualan'] === []) {
                $this->throwException('Pesanan ini tidak memiliki item untuk stasiun Anda.', 409);
            }

            $currentStatus = (string) ($formattedOrder['STATUS_TR_PENJUALAN'] ?? '');
            $allowedTransitions = match ($normalizedStation) {
                'waiter' => [
                    'ready' => 'done',
                ],
                default => $this->isPreOrderTransaction($lockedTransaksi)
                    ? [
                        'paid_dp' => 'processing',
                        'processing' => 'awaiting_full_payment',
                    ]
                    : [
                        'paid' => 'processing',
                        'processing' => 'ready',
                    ],
            };
            $expectedNextStatus = $allowedTransitions[$currentStatus] ?? null;

            if ($expectedNextStatus === null || $expectedNextStatus !== $normalizedNextStatus) {
                $this->throwException('Perubahan status pesanan ini tidak valid.', 409, [
                    'STATUS_TR_PENJUALAN' => $currentStatus,
                    'status_tujuan' => $normalizedNextStatus,
                ]);
            }

            if ($normalizedNextStatus === 'done') {
                $lockedTransaksi->update([
                    'STATUS_TR_PENJUALAN' => 'done',
                ]);
            } else {
                $this->applyStationDetailStatusTransition(
                    $lockedTransaksi,
                    $normalizedStation,
                    $normalizedNextStatus,
                );
                $this->syncTransactionStatusFromDetailStatuses($lockedTransaksi);
            }

            return $this->formatStationOrder(
                $lockedTransaksi->fresh()->load('detailPenjualan.menu'),
                $normalizedStation,
            );
        });
    }

    public function updateStationOrderDetailStatus(
        TrPenjualanCoffeeshop $transaksi,
        string $station,
        string $detailStatus
    ): array {
        if ($this->normalizeStationKey($station) === 'waiter') {
            $this->throwException('Waiter hanya dapat memperbarui status transaksi.', 422);
        }

        $normalizedDetailStatus = $this->normalizeDetailStatus($detailStatus, '');

        if ($normalizedDetailStatus === '') {
            $this->throwException('Status detail pesanan tidak valid.', 422);
        }

        $nextStatus = match ($normalizedDetailStatus) {
            self::DETAIL_STATUS_PROCESSING => 'processing',
            self::DETAIL_STATUS_COMPLETED => $this->isPreOrderTransaction($transaksi)
                ? 'awaiting_full_payment'
                : 'ready',
            default => null,
        };

        if ($nextStatus === null) {
            $this->throwException('Status detail pesanan tidak valid.', 422);
        }

        return $this->updateStationOrderStatus($transaksi, $station, $nextStatus);
    }

    private function applyStationDetailStatusTransition(
        TrPenjualanCoffeeshop $transaksi,
        string $station,
        string $nextStatus
    ): void {
        $targetDetailStatus = match ($nextStatus) {
            'processing' => self::DETAIL_STATUS_PROCESSING,
            'ready', 'awaiting_full_payment' => self::DETAIL_STATUS_COMPLETED,
            default => null,
        };

        if ($targetDetailStatus === null) {
            return;
        }

        $transaksi->loadMissing('detailPenjualan.menu');
        $stationDetails = $transaksi->detailPenjualan
            ->filter(
                fn (DtPenjualan $detail): bool => $this->stationCategoryMatches(
                    $detail->menu?->KATEGORI_MENU,
                    $station,
                ),
            )
            ->values();

        if ($stationDetails->isEmpty()) {
            $this->throwException('Pesanan ini tidak memiliki item untuk stasiun Anda.', 409);
        }

        foreach ($stationDetails as $detail) {
            $currentDetailStatus = $this->normalizeDetailStatus($detail->DETAIL_STATUS);

            if (
                $targetDetailStatus === self::DETAIL_STATUS_PROCESSING
                && $currentDetailStatus === self::DETAIL_STATUS_COMPLETED
            ) {
                continue;
            }

            if ($currentDetailStatus === $targetDetailStatus) {
                continue;
            }

            $detail->update([
                'DETAIL_STATUS' => $targetDetailStatus,
            ]);
        }
    }

    private function syncTransactionStatusFromDetailStatuses(TrPenjualanCoffeeshop $transaksi): void
    {
        $transaksi->loadMissing('detailPenjualan');

        $currentStatus = (string) $transaksi->STATUS_TR_PENJUALAN;

        if (
            in_array(
                $currentStatus,
                ['draft', 'pending', 'verified', 'rejected', 'pending_dp_confirmation', 'pending_full_confirmation', 'full_payment_confirmed', 'ready', 'done', 'expired'],
                true,
            )
        ) {
            return;
        }

        $detailStatuses = $transaksi->detailPenjualan
            ->map(fn (DtPenjualan $detail): string => $this->normalizeDetailStatus($detail->DETAIL_STATUS))
            ->values();

        if ($detailStatuses->isEmpty()) {
            return;
        }

        $hasQueued = $detailStatuses->contains(self::DETAIL_STATUS_QUEUED);
        $hasProcessing = $detailStatuses->contains(self::DETAIL_STATUS_PROCESSING);
        $hasCompleted = $detailStatuses->contains(self::DETAIL_STATUS_COMPLETED);
        $allCompleted = $detailStatuses->every(
            fn (string $status): bool => $status === self::DETAIL_STATUS_COMPLETED,
        );

        $nextStatus = null;

        if ($allCompleted) {
            $nextStatus = $this->isPreOrderTransaction($transaksi)
                ? 'awaiting_full_payment'
                : 'ready';
        } elseif ($hasProcessing || ($hasQueued && $hasCompleted)) {
            $nextStatus = 'processing';
        } elseif ($hasQueued) {
            $nextStatus = $this->isPreOrderTransaction($transaksi) ? 'paid_dp' : 'paid';
        }

        if ($nextStatus === null || $nextStatus === $currentStatus) {
            return;
        }

        $transaksi->update([
            'STATUS_TR_PENJUALAN' => $nextStatus,
        ]);
    }

    public function getCashierMenuOptions(?string $search = null, bool $availableOnly = false): array
    {
        $menus = MenuCoffeeshop::query()
            ->notDeleted()
            ->with('detailPromo.promo')
            ->when(filled($search), function ($builder) use ($search) {
                $builder->where('NAMA_MENU_COFFEESHOP', 'like', '%' . trim((string) $search) . '%');
            })
            ->orderBy('NAMA_MENU_COFFEESHOP')
            ->get()
            ->map(function (MenuCoffeeshop $menu): array {
                $pricing = $this->resolveMenuPricing($menu);
                $stokTersedia = $this->getAvailableStockForMenu((int) $menu->ID_MENU_COFFEESHOP);

                return [
                    'ID_MENU_COFFEESHOP' => (int) $menu->ID_MENU_COFFEESHOP,
                    'NAMA_MENU_COFFEESHOP' => $menu->NAMA_MENU_COFFEESHOP,
                    'KATEGORI_MENU' => $menu->KATEGORI_MENU,
                    'LINK_FOTO_MENU' => $menu->LINK_FOTO_MENU,
                    'image' => $menu->LINK_FOTO_MENU,
                    'HARGA_JUAL_MENU' => $pricing['base_price'],
                    'HARGA_FINAL' => $pricing['final_price'],
                    'POTONGAN_PROMO' => $pricing['discount_value'],
                    'STOK_TERSEDIA' => $stokTersedia,
                ];
            });

        if ($availableOnly) {
            $menus = $menus->filter(fn (array $menu): bool => $menu['STOK_TERSEDIA'] > 0)->values();
        }

        return [
            'menu' => $menus->values()->all(),
        ];
    }

    public function createCashierOrder(array $payload): array
    {
        return DB::transaction(function () use ($payload): array {
            $today = now()->toDateString();
            $isImmediatePayment = (bool) ($payload['LANGSUNG_BAYAR'] ?? false);
            $resolvedOrderType = $this->normalizeCashierOrderType($payload['JENIS_PENJUALAN'] ?? 'dine in');
            $scheduledOrderDate = $this->resolveScheduledOrderDate(
                $resolvedOrderType,
                $payload,
            );

            $transaksi = TrPenjualanCoffeeshop::create([
                'ID_JADWAL_COFFEESHOP' => null,
                'TGL_TR_PENJUALAN' => $today,
                'TGL_PEMESANAN' => $scheduledOrderDate,
                'NAMA_PEMBELI' => $payload['NAMA_PEMBELI'] ?? 'Pelanggan',
                'JENIS_PENJUALAN' => $resolvedOrderType,
                'METODE_BAYAR' => $payload['METODE_BAYAR'] ?? null,
                'ALAMAT_PEMBELI' => $payload['ALAMAT_PEMBELI'] ?? null,
                'DP_PENJUALAN' => round((float) ($payload['DP_PENJUALAN'] ?? 0), 2),
                'TOTAL_PENJUALAN' => 0,
                'POTONGAN_DISKON' => 0,
                'SESSION_TOKEN' => Str::lower((string) Str::uuid()),
                'STATUS_TR_PENJUALAN' => 'pending',
            ]);

            $lockedTransaksi = TrPenjualanCoffeeshop::query()
                ->where('ID_TR_PENJUALAN', $transaksi->ID_TR_PENJUALAN)
                ->lockForUpdate()
                ->first();

            if (! $lockedTransaksi instanceof TrPenjualanCoffeeshop) {
                $this->throwException('Pesanan baru gagal dibuat.', 409);
            }

            $this->syncCashierOrderItems($lockedTransaksi, $payload);

            if ($isImmediatePayment) {
                $this->completeCashierOrderPaymentOnCreate($lockedTransaksi, $payload);
            }

            return $this->formatCashierOrder($lockedTransaksi->fresh()->load('detailPenjualan.menu'));
        });
    }

    public function verifyCashierOrder(TrPenjualanCoffeeshop $transaksi): array
    {
        return DB::transaction(function () use ($transaksi): array {
            $lockedTransaksi = TrPenjualanCoffeeshop::query()
                ->where('ID_TR_PENJUALAN', $transaksi->ID_TR_PENJUALAN)
                ->lockForUpdate()
                ->first();

            if (! $lockedTransaksi instanceof TrPenjualanCoffeeshop) {
                $this->throwException('Pesanan tidak ditemukan.', 404);
            }

            $this->ensureCashierOrderAccessible($lockedTransaksi);

            if (! $this->isPreOrderTransaction($lockedTransaksi)) {
                $this->throwException('Verifikasi pesanan hanya berlaku untuk pre order.', 409);
            }

            if ($lockedTransaksi->STATUS_TR_PENJUALAN === 'verified') {
                $this->throwException('Pre order ini sudah diverifikasi.', 409);
            }

            if ($lockedTransaksi->STATUS_TR_PENJUALAN !== 'pending') {
                $this->throwException('Pre order ini tidak bisa diverifikasi.', 409, [
                    'STATUS_TR_PENJUALAN' => $lockedTransaksi->STATUS_TR_PENJUALAN,
                ]);
            }

            $lockedTransaksi->update([
                'STATUS_TR_PENJUALAN' => 'verified',
            ]);

            return $this->formatCashierOrder($lockedTransaksi->fresh()->load('detailPenjualan.menu'));
        });
    }

    public function rejectCashierOrder(TrPenjualanCoffeeshop $transaksi): array
    {
        return DB::transaction(function () use ($transaksi): array {
            $lockedTransaksi = TrPenjualanCoffeeshop::query()
                ->where('ID_TR_PENJUALAN', $transaksi->ID_TR_PENJUALAN)
                ->lockForUpdate()
                ->first();

            if (! $lockedTransaksi instanceof TrPenjualanCoffeeshop) {
                $this->throwException('Pesanan tidak ditemukan.', 404);
            }

            $this->ensureCashierOrderAccessible($lockedTransaksi);

            if (! $this->isPreOrderTransaction($lockedTransaksi)) {
                $this->throwException('Penolakan pesanan hanya berlaku untuk pre order.', 409);
            }

            if ($lockedTransaksi->STATUS_TR_PENJUALAN === 'rejected') {
                $this->throwException('Pre order ini sudah ditolak.', 409);
            }

            if ($lockedTransaksi->STATUS_TR_PENJUALAN !== 'pending') {
                $this->throwException('Pre order ini tidak bisa ditolak.', 409, [
                    'STATUS_TR_PENJUALAN' => $lockedTransaksi->STATUS_TR_PENJUALAN,
                ]);
            }

            $lockedTransaksi->update([
                'STATUS_TR_PENJUALAN' => 'rejected',
            ]);

            return $this->formatCashierOrder($lockedTransaksi->fresh()->load('detailPenjualan.menu'));
        });
    }

    public function updateCashierOrder(TrPenjualanCoffeeshop $transaksi, array $payload): array
    {
        return DB::transaction(function () use ($transaksi, $payload): array {
            $lockedTransaksi = TrPenjualanCoffeeshop::query()
                ->where('ID_TR_PENJUALAN', $transaksi->ID_TR_PENJUALAN)
                ->lockForUpdate()
                ->first();

            if (! $lockedTransaksi instanceof TrPenjualanCoffeeshop) {
                $this->throwException('Pesanan tidak ditemukan.', 404);
            }

            $this->ensureCashierOrderEditable($lockedTransaksi);
            $this->syncCashierOrderItems($lockedTransaksi, $payload);

            return $this->formatCashierOrder($lockedTransaksi->fresh()->load('detailPenjualan.menu'));
        });
    }

    public function verifyCashierPayment(TrPenjualanCoffeeshop $transaksi, array $payload): array
    {
        return DB::transaction(function () use ($transaksi, $payload): array {
            $lockedTransaksi = TrPenjualanCoffeeshop::query()
                ->where('ID_TR_PENJUALAN', $transaksi->ID_TR_PENJUALAN)
                ->lockForUpdate()
                ->first();

            if (! $lockedTransaksi instanceof TrPenjualanCoffeeshop) {
                $this->throwException('Pesanan tidak ditemukan.', 404);
            }

            $this->ensureCashierOrderAccessible($lockedTransaksi);

            $isPreOrder = $this->isPreOrderTransaction($lockedTransaksi);
            $currentStatus = (string) $lockedTransaksi->STATUS_TR_PENJUALAN;

            if ($isPreOrder) {
                if ($currentStatus === 'done') {
                    $this->throwException('Pre order ini sudah lunas dan selesai diproses.', 409);
                }

                if (in_array($currentStatus, ['verified', 'pending_dp_confirmation'], true)) {
                    $this->deductStockForCashierOrderPayment($lockedTransaksi);

            $lockedTransaksi->update([
                'METODE_BAYAR' => $payload['METODE_BAYAR'] ?? $lockedTransaksi->METODE_BAYAR,
                'BUKTI_DP' => $this->resolvePaymentProofValue($payload, 'BUKTI_DP', $lockedTransaksi->BUKTI_DP),
                'STATUS_TR_PENJUALAN' => 'paid_dp',
            ]);
                    $this->markTransactionDetailsAsQueued($lockedTransaksi);

                    return $this->formatCashierOrder($lockedTransaksi->fresh()->load('detailPenjualan.menu'));
                }

                if (in_array($currentStatus, ['awaiting_full_payment', 'pending_full_confirmation'], true)) {
            $lockedTransaksi->update([
                'METODE_BAYAR' => $payload['METODE_BAYAR'] ?? $lockedTransaksi->METODE_BAYAR,
                'BUKTI_LUNAS' => $this->resolvePaymentProofValue($payload, 'BUKTI_LUNAS', $lockedTransaksi->BUKTI_LUNAS),
                'STATUS_TR_PENJUALAN' => 'full_payment_confirmed',
            ]);

                    return $this->formatCashierOrder($lockedTransaksi->fresh()->load('detailPenjualan.menu'));
                }

                if ($currentStatus === 'paid_dp') {
                    $this->throwException(
                        'Pre order ini sudah dibayar DP dan masih menunggu proses persiapan.',
                        409,
                    );
                }

                if ($currentStatus === 'processing') {
                    $this->throwException(
                        'Pre order ini masih diproses. Pembayaran lunas dilakukan setelah pesanan siap diambil.',
                        409,
                    );
                }

                if ($currentStatus === 'ready') {
                    $this->throwException(
                        'Pre order ini sudah siap diambil dan pembayaran lunasnya sudah diverifikasi.',
                        409,
                    );
                }

                if ($currentStatus === 'full_payment_confirmed') {
                    $this->throwException(
                        'Pelunasan pre order ini sudah diverifikasi dan tinggal menunggu dinyatakan siap diantar atau diambil.',
                        409,
                    );
                }

                $this->throwException('Pre order ini belum bisa diproses pembayarannya.', 409, [
                    'STATUS_TR_PENJUALAN' => $currentStatus,
                ]);
            }

            if ($currentStatus === 'paid') {
                $this->throwException('Pembayaran pesanan ini sudah diverifikasi.', 409);
            }

            if ($currentStatus !== 'pending') {
                $this->throwException('Pesanan ini tidak bisa diverifikasi pembayarannya.', 409, [
                    'STATUS_TR_PENJUALAN' => $currentStatus,
                ]);
            }

            $this->deductStockForCashierOrderPayment($lockedTransaksi);

            $lockedTransaksi->update([
                'METODE_BAYAR' => $payload['METODE_BAYAR'] ?? $lockedTransaksi->METODE_BAYAR,
                'BUKTI_LUNAS' => $this->resolvePaymentProofValue($payload, 'BUKTI_LUNAS', $lockedTransaksi->BUKTI_LUNAS),
                'STATUS_TR_PENJUALAN' => 'paid',
            ]);
            $this->markTransactionDetailsAsQueued($lockedTransaksi);

            return $this->formatCashierOrder($lockedTransaksi->fresh()->load('detailPenjualan.menu'));
        });
    }

    public function rejectCashierPayment(TrPenjualanCoffeeshop $transaksi): array
    {
        return DB::transaction(function () use ($transaksi): array {
            $lockedTransaksi = TrPenjualanCoffeeshop::query()
                ->where('ID_TR_PENJUALAN', $transaksi->ID_TR_PENJUALAN)
                ->lockForUpdate()
                ->first();

            if (! $lockedTransaksi instanceof TrPenjualanCoffeeshop) {
                $this->throwException('Pesanan tidak ditemukan.', 404);
            }

            $this->ensureCashierOrderAccessible($lockedTransaksi);

            if (! $this->isPreOrderTransaction($lockedTransaksi)) {
                $this->throwException('Penolakan konfirmasi pembayaran hanya berlaku untuk pre order.', 409);
            }

            $currentStatus = (string) $lockedTransaksi->STATUS_TR_PENJUALAN;
            $nextStatus = match ($currentStatus) {
                'pending_dp_confirmation' => 'verified',
                'pending_full_confirmation' => 'awaiting_full_payment',
                default => null,
            };

            if ($nextStatus === null) {
                $this->throwException('Konfirmasi pembayaran pre order ini tidak bisa ditolak.', 409, [
                    'STATUS_TR_PENJUALAN' => $currentStatus,
                ]);
            }

            $lockedTransaksi->update([
                'STATUS_TR_PENJUALAN' => $nextStatus,
                'METODE_BAYAR' => null,
            ]);

            return $this->formatCashierOrder($lockedTransaksi->fresh()->load('detailPenjualan.menu'));
        });
    }

    public function confirmCustomerPayment(string $sessionToken, array $payload): array
    {
        $transaksi = $this->findTransactionBySessionToken($sessionToken);

        if (! $transaksi instanceof TrPenjualanCoffeeshop) {
            $this->throwException('Session pelanggan tidak ditemukan.', 404);
        }

        return DB::transaction(function () use ($transaksi, $payload): array {
            $lockedTransaksi = TrPenjualanCoffeeshop::query()
                ->where('ID_TR_PENJUALAN', $transaksi->ID_TR_PENJUALAN)
                ->lockForUpdate()
                ->first();

            if (! $lockedTransaksi instanceof TrPenjualanCoffeeshop) {
                $this->throwException('Pesanan tidak ditemukan.', 404);
            }

            $this->ensureSessionAccessible($lockedTransaksi);

            if (! $this->isPreOrderTransaction($lockedTransaksi)) {
                $this->throwException('Konfirmasi pembayaran ini hanya berlaku untuk pre order.', 409);
            }

            $currentStatus = (string) $lockedTransaksi->STATUS_TR_PENJUALAN;
            $nextStatus = match ($currentStatus) {
                'verified' => 'pending_dp_confirmation',
                'awaiting_full_payment' => 'pending_full_confirmation',
                default => null,
            };

            if ($currentStatus === 'pending_dp_confirmation' || $currentStatus === 'pending_full_confirmation') {
                $this->throwException(
                    'Pembayaran Anda sudah dikonfirmasi dan sedang menunggu verifikasi petugas.',
                    409,
                );
            }

            if ($currentStatus === 'paid_dp') {
                $this->throwException(
                    'Pembayaran DP Anda sudah tercatat dan pre order sedang menunggu proses persiapan.',
                    409,
                );
            }

            if ($currentStatus === 'full_payment_confirmed') {
                $this->throwException(
                    'Pelunasan Anda sudah diverifikasi. Pesanan sedang menunggu dinyatakan siap diantar atau diambil.',
                    409,
                );
            }

            if ($nextStatus === null) {
                $this->throwException('Status pre order ini belum bisa mengirim konfirmasi pembayaran.', 409, [
                    'STATUS_TR_PENJUALAN' => $currentStatus,
                ]);
            }

            $proofField = $nextStatus === 'pending_dp_confirmation' ? 'BUKTI_DP' : 'BUKTI_LUNAS';
            $proofValue = $this->resolvePaymentProofValue($payload, $proofField, $lockedTransaksi->{$proofField});

            if ($this->requiresPaymentProof($payload) && blank($proofValue)) {
                $this->throwException('Bukti pembayaran wajib diisi untuk metode QRIS atau transfer.', 422);
            }

            $lockedTransaksi->update([
                'METODE_BAYAR' => $payload['METODE_BAYAR'] ?? $lockedTransaksi->METODE_BAYAR,
                'BUKTI_DP' => $nextStatus === 'pending_dp_confirmation'
                    ? $proofValue
                    : $lockedTransaksi->BUKTI_DP,
                'BUKTI_LUNAS' => $nextStatus === 'pending_full_confirmation'
                    ? $proofValue
                    : $lockedTransaksi->BUKTI_LUNAS,
                'STATUS_TR_PENJUALAN' => $nextStatus,
            ]);

            $lockedTransaksi->loadMissing('detailPenjualan.menu');

            $detailItems = $lockedTransaksi->detailPenjualan
                ->sortBy('ID_DT_PENJUALAN')
                ->map(fn (DtPenjualan $detail): array => $this->formatCashierOrderItem($detail))
                ->values()
                ->all();

            return [
                'transaksi' => $this->formatTransaction($lockedTransaksi->fresh()),
                'detail_penjualan' => $detailItems,
                'summary' => [
                    'total_item' => array_sum(array_column($detailItems, 'JML_ITEM_PENJUALAN')),
                    'potongan_diskon' => round((float) ($lockedTransaksi->POTONGAN_DISKON ?? 0), 2),
                    'total_pembayaran' => round((float) ($lockedTransaksi->TOTAL_PENJUALAN ?? 0), 2),
                ],
            ];
        });
    }

    public function markPreOrderReady(TrPenjualanCoffeeshop $transaksi): array
    {
        return DB::transaction(function () use ($transaksi): array {
            $lockedTransaksi = TrPenjualanCoffeeshop::query()
                ->where('ID_TR_PENJUALAN', $transaksi->ID_TR_PENJUALAN)
                ->lockForUpdate()
                ->first();

            if (! $lockedTransaksi instanceof TrPenjualanCoffeeshop) {
                $this->throwException('Pesanan tidak ditemukan.', 404);
            }

            $this->ensureCashierOrderAccessible($lockedTransaksi);

            if (! $this->isPreOrderTransaction($lockedTransaksi)) {
                $this->throwException('Status siap diantar atau diambil hanya berlaku untuk pre order.', 409);
            }

            $currentStatus = (string) $lockedTransaksi->STATUS_TR_PENJUALAN;

            if ($currentStatus === 'ready') {
                $this->throwException('Pre order ini sudah ditandai siap diantar atau diambil.', 409);
            }

            if ($currentStatus === 'done') {
                $this->throwException('Pre order ini sudah selesai diantar atau diambil.', 409);
            }

            if ($currentStatus !== 'full_payment_confirmed') {
                $this->throwException('Pre order ini belum bisa ditandai siap diantar atau diambil.', 409, [
                    'STATUS_TR_PENJUALAN' => $currentStatus,
                ]);
            }

            $lockedTransaksi->update([
                'STATUS_TR_PENJUALAN' => 'ready',
            ]);

            return $this->formatCashierOrder($lockedTransaksi->fresh()->load('detailPenjualan.menu'));
        });
    }

    public function completePreOrderProcessing(TrPenjualanCoffeeshop $transaksi): array
    {
        return DB::transaction(function () use ($transaksi): array {
            $lockedTransaksi = TrPenjualanCoffeeshop::query()
                ->where('ID_TR_PENJUALAN', $transaksi->ID_TR_PENJUALAN)
                ->lockForUpdate()
                ->first();

            if (! $lockedTransaksi instanceof TrPenjualanCoffeeshop) {
                $this->throwException('Pesanan tidak ditemukan.', 404);
            }

            $this->ensureCashierOrderAccessible($lockedTransaksi);

            if (! $this->isPreOrderTransaction($lockedTransaksi)) {
                $this->throwException('Status selesai diproses hanya berlaku untuk pre order.', 409);
            }

            $currentStatus = (string) $lockedTransaksi->STATUS_TR_PENJUALAN;

            if ($currentStatus !== 'processing') {
                $this->throwException('Pre order ini belum bisa ditandai selesai diproses.', 409, [
                    'STATUS_TR_PENJUALAN' => $currentStatus,
                ]);
            }

            $lockedTransaksi->loadMissing('detailPenjualan.menu');

            foreach ($lockedTransaksi->detailPenjualan as $detail) {
                if ($this->normalizeDetailStatus($detail->DETAIL_STATUS) === self::DETAIL_STATUS_COMPLETED) {
                    continue;
                }

                $detail->update([
                    'DETAIL_STATUS' => self::DETAIL_STATUS_COMPLETED,
                ]);
            }

            $lockedTransaksi->update([
                'STATUS_TR_PENJUALAN' => 'awaiting_full_payment',
            ]);

            return $this->formatCashierOrder($lockedTransaksi->fresh()->load('detailPenjualan.menu'));
        });
    }

    public function markPreOrderDone(TrPenjualanCoffeeshop $transaksi): array
    {
        return DB::transaction(function () use ($transaksi): array {
            $lockedTransaksi = TrPenjualanCoffeeshop::query()
                ->where('ID_TR_PENJUALAN', $transaksi->ID_TR_PENJUALAN)
                ->lockForUpdate()
                ->first();

            if (! $lockedTransaksi instanceof TrPenjualanCoffeeshop) {
                $this->throwException('Pesanan tidak ditemukan.', 404);
            }

            $this->ensureCashierOrderAccessible($lockedTransaksi);

            if (! $this->isPreOrderTransaction($lockedTransaksi)) {
                $this->throwException('Status selesai penyerahan hanya berlaku untuk pre order.', 409);
            }

            $currentStatus = (string) $lockedTransaksi->STATUS_TR_PENJUALAN;

            if ($currentStatus === 'done') {
                $this->throwException('Pre order ini sudah selesai diserahkan.', 409);
            }

            if ($currentStatus !== 'ready') {
                $this->throwException('Pre order ini belum bisa ditandai selesai diserahkan.', 409, [
                    'STATUS_TR_PENJUALAN' => $currentStatus,
                ]);
            }

            $lockedTransaksi->update([
                'STATUS_TR_PENJUALAN' => 'done',
            ]);

            return $this->formatCashierOrder($lockedTransaksi->fresh()->load('detailPenjualan.menu'));
        });
    }

    public function confirmCustomerDone(string $sessionToken): array
    {
        $transaksi = $this->findTransactionBySessionToken($sessionToken);

        if (! $transaksi instanceof TrPenjualanCoffeeshop) {
            $this->throwException('Session pelanggan tidak ditemukan.', 404);
        }

        return DB::transaction(function () use ($transaksi): array {
            $lockedTransaksi = TrPenjualanCoffeeshop::query()
                ->where('ID_TR_PENJUALAN', $transaksi->ID_TR_PENJUALAN)
                ->lockForUpdate()
                ->first();

            if (! $lockedTransaksi instanceof TrPenjualanCoffeeshop) {
                $this->throwException('Pesanan tidak ditemukan.', 404);
            }

            $this->ensureSessionAccessible($lockedTransaksi);

            if (! $this->isPreOrderTransaction($lockedTransaksi)) {
                $this->throwException('Status selesai penyerahan hanya berlaku untuk pre order.', 409);
            }

            $currentStatus = (string) $lockedTransaksi->STATUS_TR_PENJUALAN;

            if ($currentStatus === 'done') {
                $this->throwException('Pre order ini sudah selesai diserahkan.', 409);
            }

            if ($currentStatus !== 'ready') {
                $this->throwException('Pre order ini belum bisa ditandai selesai diserahkan.', 409, [
                    'STATUS_TR_PENJUALAN' => $currentStatus,
                ]);
            }

            $lockedTransaksi->update([
                'STATUS_TR_PENJUALAN' => 'done',
            ]);

            $lockedTransaksi->loadMissing('detailPenjualan.menu');

            $detailItems = $lockedTransaksi->detailPenjualan
                ->sortBy('ID_DT_PENJUALAN')
                ->map(fn (DtPenjualan $detail): array => $this->formatCashierOrderItem($detail))
                ->values()
                ->all();

            return [
                'transaksi' => $this->formatTransaction($lockedTransaksi->fresh()),
                'detail_penjualan' => $detailItems,
                'summary' => [
                    'total_item' => array_sum(array_column($detailItems, 'JML_ITEM_PENJUALAN')),
                    'potongan_diskon' => round((float) ($lockedTransaksi->POTONGAN_DISKON ?? 0), 2),
                    'total_pembayaran' => round((float) ($lockedTransaksi->TOTAL_PENJUALAN ?? 0), 2),
                ],
            ];
        });
    }

    private function findTransactionBySessionToken(string $sessionToken): ?TrPenjualanCoffeeshop
    {
        return TrPenjualanCoffeeshop::query()
            ->where('SESSION_TOKEN', $sessionToken)
            ->first();
    }

    private function ensureSessionAccessible(
        TrPenjualanCoffeeshop $transaksi,
        bool $mustBeDraft = false
    ): void {
        if ($this->isDraftSessionExpired($transaksi)) {
            $transaksi->update([
                'STATUS_TR_PENJUALAN' => 'expired',
            ]);

            $this->throwException(
                'Session pelanggan sudah expired. Silakan scan QR ulang.',
                409,
            );
        }

        if ($transaksi->STATUS_TR_PENJUALAN === 'expired') {
            $this->throwException(
                'Session pelanggan sudah expired. Silakan scan QR ulang.',
                409,
            );
        }

        if ($mustBeDraft && $transaksi->STATUS_TR_PENJUALAN !== 'draft') {
            $message = $transaksi->STATUS_TR_PENJUALAN === 'pending'
                ? 'Pesanan ini sudah di-checkout dan sedang menunggu proses. Session pelanggan tidak bisa dipakai pilih menu lagi.'
                : 'Transaksi ini sudah tidak bisa diubah karena statusnya bukan draft.';

            $this->throwException($message, 409, [
                'STATUS_TR_PENJUALAN' => $transaksi->STATUS_TR_PENJUALAN,
            ]);
        }
    }

    private function ensureCartItemBelongsToTransaction(
        TrPenjualanCoffeeshop $transaksi,
        KeranjangCoffeeshop $keranjangCoffeeshop
    ): void {
        if ((int) $keranjangCoffeeshop->ID_TR_PENJUALAN !== (int) $transaksi->ID_TR_PENJUALAN) {
            $this->throwException('Item keranjang tidak ditemukan pada session ini.', 404);
        }
    }

    private function isDraftSessionExpired(TrPenjualanCoffeeshop $transaksi): bool
    {
        if ($transaksi->STATUS_TR_PENJUALAN !== 'draft') {
            return false;
        }

        $tanggalTransaksi = $this->formatDateValue($transaksi->TGL_TR_PENJUALAN)
            ?? $this->formatDateValue($transaksi->TGL_PEMESANAN);

        if ($tanggalTransaksi === null) {
            return false;
        }

        return $tanggalTransaksi < now()->toDateString();
    }

    private function buildCartQuantityMap(iterable $items): array
    {
        $quantityMap = [];

        foreach ($items as $item) {
            $menuId = 0;
            $qty = 0;

            if ($item instanceof KeranjangCoffeeshop) {
                $menuId = (int) $item->ID_MENU_COFFEESHOP;
                $qty = (int) $item->JML_ITEM_KERANJANG;
            } elseif (is_array($item)) {
                $menuId = (int) ($item['ID_MENU_COFFEESHOP'] ?? 0);
                $qty = (int) ($item['JML_ITEM_KERANJANG'] ?? $item['qty'] ?? 0);
            }

            if ($menuId <= 0 || $qty <= 0) {
                continue;
            }

            $quantityMap[$menuId] = ($quantityMap[$menuId] ?? 0) + $qty;
        }

        return $quantityMap;
    }

    private function getActiveBundlingPromos(): Collection
    {
        return Promo::query()
            ->with(['detailPromo.menu'])
            ->get()
            ->filter(fn (Promo $promo): bool => $this->isPromoActive($promo))
            ->values();
    }

    private function getActiveDiskonPromos(): Collection
    {
        return Diskon::query()
            ->get()
            ->filter(fn (Diskon $diskon): bool => $this->isDiskonActive($diskon))
            ->values();
    }

    private function isPromoActive(Promo $promo): bool
    {
        $today = now()->toDateString();
        $statusPromo = Str::lower(trim((string) $promo->STATUS_PROMO));
        $mulaiPromo = $this->formatDateValue($promo->TGL_MULAI_PROMO);
        $selesaiPromo = $this->formatDateValue($promo->TGL_SELESAI_PROMO);

        if ($statusPromo !== 'aktif') {
            return false;
        }

        if ($mulaiPromo !== null && $mulaiPromo > $today) {
            return false;
        }

        if ($selesaiPromo !== null && $selesaiPromo < $today) {
            return false;
        }

        return true;
    }

    private function isDiskonActive(Diskon $diskon): bool
    {
        $today = now()->toDateString();
        $statusDiskon = Str::lower(trim((string) $diskon->STATUS_DISKON));
        $mulaiDiskon = $this->formatDateValue($diskon->TGL_MULAI_DISKON);
        $selesaiDiskon = $this->formatDateValue($diskon->TGL_SELESAI_DISKON);

        if ($statusDiskon !== 'aktif') {
            return false;
        }

        if ($mulaiDiskon !== null && $mulaiDiskon > $today) {
            return false;
        }

        if ($selesaiDiskon !== null && $selesaiDiskon < $today) {
            return false;
        }

        return true;
    }

    private function evaluateBundlingPromoOption(Promo $promo, array $quantityMap): array
    {
        $promo->loadMissing(['detailPromo.menu']);

        $detailRows = $promo->detailPromo
            ->filter(fn (DtPromo $detail): bool => (int) ($detail->ID_MENU_COFFEESHOP ?? 0) > 0)
            ->filter(fn (DtPromo $detail): bool => $detail->menu instanceof MenuCoffeeshop)
            ->values();
        $menuNames = $detailRows
            ->map(fn (DtPromo $detail): string => (string) optional($detail->menu)->NAMA_MENU_COFFEESHOP)
            ->filter(fn (string $name): bool => trim($name) !== '')
            ->values()
            ->all();
        $menuIds = $detailRows
            ->pluck('ID_MENU_COFFEESHOP')
            ->map(fn ($value): int => (int) $value)
            ->filter(fn (int $value): bool => $value > 0)
            ->values()
            ->all();
        $hargaNormal = round((float) $detailRows->sum(function (DtPromo $detail): float {
            $menuPrice = (float) optional($detail->menu)->HARGA_JUAL_MENU;
            $storedSubtotal = (float) ($detail->SUBTOTAL_PROMO ?? 0);

            return $storedSubtotal > 0 ? $storedSubtotal : $menuPrice;
        }), 2);
        $hargaPromo = round((float) ($promo->HARGA_PROMO ?? 0), 2);
        $potonganPerBundle = round(max(0, $hargaNormal - $hargaPromo), 2);
        $jumlahBundle = count($menuIds) > 0
            ? min(array_map(fn (int $menuId): int => (int) ($quantityMap[$menuId] ?? 0), $menuIds))
            : 0;
        $missingMenuNames = [];

        foreach ($detailRows as $detail) {
            $menuId = (int) ($detail->ID_MENU_COFFEESHOP ?? 0);

            if ($menuId <= 0 || (int) ($quantityMap[$menuId] ?? 0) > 0) {
                continue;
            }

            $menuName = trim((string) optional($detail->menu)->NAMA_MENU_COFFEESHOP);

            if ($menuName !== '') {
                $missingMenuNames[] = $menuName;
            }
        }

        $eligible = $jumlahBundle > 0 && $potonganPerBundle > 0;
        $discountAmount = $eligible ? round($potonganPerBundle * $jumlahBundle, 2) : 0.0;
        $description = count($menuNames) > 0
            ? sprintf(
                '%s jadi Rp%s untuk setiap paket lengkap.',
                implode(' + ', $menuNames),
                number_format($hargaPromo, 0, ',', '.'),
            )
            : 'Promo bundling aktif untuk kombinasi menu tertentu.';

        return [
            'id' => (int) $promo->ID_PROMO,
            'jenis' => 'bundling',
            'namaPromo' => $promo->NAMA_PROMO,
            'description' => $description,
            'hargaPromo' => $hargaPromo,
            'hargaNormal' => $hargaNormal,
            'persenDiskon' => null,
            'menuIds' => $menuIds,
            'menuNames' => $menuNames,
            'eligible' => $eligible,
            'discountAmount' => $discountAmount,
            'discountPerBundle' => $potonganPerBundle,
            'bundleCount' => max(0, (int) $jumlahBundle),
            'missingMenuNames' => array_values(array_unique($missingMenuNames)),
            'foto' => $promo->LINK_GAMBAR_PROMO
                ?? optional($detailRows->first()?->menu)->LINK_FOTO_MENU,
        ];
    }

    private function evaluateDiskonPromoOption(Diskon $diskon, float $subtotal): array
    {
        $persenDiskon = round((float) ($diskon->PERSEN_DISKON ?? 0), 2);
        $eligible = $subtotal > 0 && $persenDiskon > 0;

        return [
            'id' => (int) $diskon->ID_DISKON,
            'jenis' => 'diskon',
            'namaPromo' => $diskon->NAMA_DISKON,
            'description' => sprintf('Diskon %.0f%% untuk total pesanan Anda.', $persenDiskon),
            'hargaPromo' => null,
            'hargaNormal' => null,
            'persenDiskon' => $persenDiskon,
            'menuIds' => [],
            'menuNames' => [],
            'eligible' => $eligible,
            'discountAmount' => $eligible ? round(($subtotal * $persenDiskon) / 100, 2) : 0.0,
            'discountPerBundle' => null,
            'bundleCount' => 0,
            'missingMenuNames' => [],
            'foto' => null,
        ];
    }

    private function resolveSelectedCustomerPromo(
        Collection $cartItems,
        float $subtotal,
        string $selectedPromoKind = '',
        ?int $selectedPromoId = null,
        bool $throwIfInvalid = false
    ): array {
        $normalizedKind = Str::lower(trim($selectedPromoKind));

        if ($normalizedKind === '' || $selectedPromoId === null || $selectedPromoId <= 0) {
            return [
                'promo' => null,
                'discountAmount' => 0.0,
            ];
        }

        if ($normalizedKind === 'bundling') {
            /** @var Promo|null $promo */
            $promo = $this->getActiveBundlingPromos()
                ->first(fn (Promo $item): bool => (int) $item->ID_PROMO === $selectedPromoId);

            if (! $promo instanceof Promo) {
                if ($throwIfInvalid) {
                    $this->throwException('Promo bundling tidak ditemukan atau sudah tidak aktif.', 422);
                }

                return [
                    'promo' => null,
                    'discountAmount' => 0.0,
                ];
            }

            $evaluation = $this->evaluateBundlingPromoOption($promo, $this->buildCartQuantityMap($cartItems));

            if (! ($evaluation['eligible'] ?? false)) {
                if ($throwIfInvalid) {
                    $this->throwException('Syarat promo bundling belum terpenuhi.', 422, [
                        'promo' => $evaluation,
                    ]);
                }

                return [
                    'promo' => null,
                    'discountAmount' => 0.0,
                ];
            }

            return [
                'promo' => $evaluation,
                'discountAmount' => round((float) ($evaluation['discountAmount'] ?? 0), 2),
            ];
        }

        if ($normalizedKind === 'diskon') {
            /** @var Diskon|null $diskon */
            $diskon = $this->getActiveDiskonPromos()
                ->first(fn (Diskon $item): bool => (int) $item->ID_DISKON === $selectedPromoId);

            if (! $diskon instanceof Diskon) {
                if ($throwIfInvalid) {
                    $this->throwException('Promo diskon tidak ditemukan atau sudah tidak aktif.', 422);
                }

                return [
                    'promo' => null,
                    'discountAmount' => 0.0,
                ];
            }

            $evaluation = $this->evaluateDiskonPromoOption($diskon, $subtotal);

            if (! ($evaluation['eligible'] ?? false)) {
                if ($throwIfInvalid) {
                    $this->throwException('Promo diskon belum bisa dipakai untuk pesanan ini.', 422, [
                        'promo' => $evaluation,
                    ]);
                }

                return [
                    'promo' => null,
                    'discountAmount' => 0.0,
                ];
            }

            return [
                'promo' => $evaluation,
                'discountAmount' => round((float) ($evaluation['discountAmount'] ?? 0), 2),
            ];
        }

        if ($throwIfInvalid) {
            $this->throwException('Jenis promo pelanggan tidak dikenali.', 422);
        }

        return [
            'promo' => null,
            'discountAmount' => 0.0,
        ];
    }

    private function buildCartSummary(TrPenjualanCoffeeshop $transaksi, bool $syncToTransaction = false): array
    {
        $transaksi->load('keranjang.menu.detailPromo.promo');

        $items = [];
        $totalItem = 0;
        $totalHarga = 0.0;
        $potonganDiskon = 0.0;

        foreach ($transaksi->keranjang as $itemKeranjang) {
            $menu = $itemKeranjang->menu;

            if (! $menu instanceof MenuCoffeeshop) {
                continue;
            }

            $pricing = $this->resolveMenuPricing($menu);
            $qty = (int) $itemKeranjang->JML_ITEM_KERANJANG;
            $lineSubtotal = round($pricing['final_price'] * $qty, 2);
            $lineDiscount = round($pricing['discount_value'] * $qty, 2);

            if ($syncToTransaction && (float) $itemKeranjang->SUBTOTAL_KERANJANG !== $lineSubtotal) {
                $itemKeranjang->update([
                    'SUBTOTAL_KERANJANG' => $lineSubtotal,
                ]);
            }

            $items[] = [
                'ID_KERANJANG' => (int) $itemKeranjang->ID_KERANJANG,
                'ID_MENU_COFFEESHOP' => (int) $menu->ID_MENU_COFFEESHOP,
                'NAMA_MENU_COFFEESHOP' => $menu->NAMA_MENU_COFFEESHOP,
                'KATEGORI_MENU' => $menu->KATEGORI_MENU,
                'LINK_FOTO_MENU' => $menu->LINK_FOTO_MENU,
                'JML_ITEM_KERANJANG' => $qty,
                'HARGA_JUAL_MENU' => $pricing['base_price'],
                'HARGA_FINAL' => $pricing['final_price'],
                'POTONGAN_PROMO' => $lineDiscount,
                'SUBTOTAL_KERANJANG' => $lineSubtotal,
                'PROMO' => $pricing['promo'],
                'STOK_TERSEDIA' => $this->getAvailableStockForMenu((int) $menu->ID_MENU_COFFEESHOP),
            ];

            $totalItem += $qty;
            $totalHarga += $lineSubtotal;
            $potonganDiskon += $lineDiscount;
        }

        if ($syncToTransaction) {
            $transaksi->update([
                'TOTAL_PENJUALAN' => round($totalHarga, 2),
                'POTONGAN_DISKON' => round($potonganDiskon, 2),
            ]);
            $transaksi->refresh();
        }

        return [
            'transaksi' => $this->formatTransaction($transaksi),
            'items' => $items,
            'summary' => [
                'total_item' => $totalItem,
                'potongan_diskon' => round($potonganDiskon, 2),
                'total_pembayaran' => round($totalHarga, 2),
            ],
        ];
    }

    private function resolveMenuPricing(MenuCoffeeshop $menu): array
    {
        $basePrice = round((float) ($menu->HARGA_JUAL_MENU ?? 0), 2);
        $activePromo = $this->findActivePromoDetail($menu);
        $promo = $activePromo?->promo;
        $discountValue = 0.0;

        if ($activePromo instanceof DtPromo && $promo instanceof Promo) {
            $promoPrice = round((float) ($promo->HARGA_PROMO ?? $basePrice), 2);
            $referencePrice = round((float) ($activePromo->SUBTOTAL_PROMO ?? $basePrice), 2);
            $discountValue = round(max(0, $referencePrice - $promoPrice), 2);
        }

        return [
            'base_price' => $basePrice,
            'discount_value' => $discountValue,
            'final_price' => round(max(0, $basePrice - $discountValue), 2),
            'promo_id' => $promo !== null ? (int) $promo->ID_PROMO : null,
            'promo' => $promo !== null ? [
                'ID_PROMO' => (int) $promo->ID_PROMO,
                'NAMA_PROMO' => $promo->NAMA_PROMO,
                'NILAI_PROMO' => $discountValue,
            ] : null,
        ];
    }

    private function findActivePromoDetail(MenuCoffeeshop $menu): ?DtPromo
    {
        $promoDetails = $menu->relationLoaded('detailPromo')
            ? $menu->detailPromo
            : $menu->detailPromo()->with('promo')->get();

        foreach ($promoDetails as $promoDetail) {
            $promo = $promoDetail->relationLoaded('promo')
                ? $promoDetail->promo
                : $promoDetail->promo()->first();

            if ($promo === null) {
                continue;
            }

            $promoDetailCount = $promo->relationLoaded('detailPromo')
                ? $promo->detailPromo->count()
                : $promo->detailPromo()->count();

            if ($promoDetailCount !== 1) {
                continue;
            }

            if (! $this->isPromoActive($promo)) {
                continue;
            }

            return $promoDetail;
        }

        return null;
    }

    private function getAvailableStockForMenu(int $menuId, ?int $excludePendingTransactionId = null): int
    {
        $stokMenu = StokMenu::query()
            ->where('ID_MENU_COFFEESHOP', $menuId)
            ->whereDate('TGL_STOK_MENU', '<=', now()->toDateString())
            ->orderByDesc('TGL_STOK_MENU')
            ->orderByDesc('ID_STOK_MENU')
            ->first();

        $stokFisik = max(0, (int) ($stokMenu->JML_STOK_MENU ?? 0));
        $stokTerpesanPending = $this->getReservedPendingQuantityForMenu(
            $menuId,
            $excludePendingTransactionId,
        );

        return max(0, $stokFisik - $stokTerpesanPending);
    }

    private function getAvailableStockByMenuIds(array $menuIds): array
    {
        $normalizedMenuIds = collect($menuIds)
            ->map(fn ($menuId): int => (int) $menuId)
            ->filter(fn (int $menuId): bool => $menuId > 0)
            ->unique()
            ->values();

        if ($normalizedMenuIds->isEmpty()) {
            return [];
        }

        $latestStockByMenuId = StokMenu::query()
            ->whereIn('ID_MENU_COFFEESHOP', $normalizedMenuIds->all())
            ->whereDate('TGL_STOK_MENU', '<=', now()->toDateString())
            ->orderByDesc('TGL_STOK_MENU')
            ->orderByDesc('ID_STOK_MENU')
            ->get()
            ->unique('ID_MENU_COFFEESHOP')
            ->keyBy('ID_MENU_COFFEESHOP');

        $reservedByMenuId = DtPenjualan::query()
            ->join(
                'tr_penjualan_coffeeshop',
                'tr_penjualan_coffeeshop.ID_TR_PENJUALAN',
                '=',
                'dt_penjualan.ID_TR_PENJUALAN',
            )
            ->whereIn('dt_penjualan.ID_MENU_COFFEESHOP', $normalizedMenuIds->all())
            ->whereIn('tr_penjualan_coffeeshop.STATUS_TR_PENJUALAN', ['pending', 'verified', 'pending_dp_confirmation'])
            ->groupBy('dt_penjualan.ID_MENU_COFFEESHOP')
            ->selectRaw('dt_penjualan.ID_MENU_COFFEESHOP, COALESCE(SUM(dt_penjualan.JML_ITEM_PENJUALAN), 0) as reserved_qty')
            ->pluck('reserved_qty', 'ID_MENU_COFFEESHOP');

        return $normalizedMenuIds
            ->mapWithKeys(function (int $menuId) use ($latestStockByMenuId, $reservedByMenuId): array {
                $physicalStock = max(0, (int) ($latestStockByMenuId->get($menuId)->JML_STOK_MENU ?? 0));
                $reservedStock = max(0, (int) ($reservedByMenuId[$menuId] ?? 0));

                return [$menuId => max(0, $physicalStock - $reservedStock)];
            })
            ->all();
    }

    private function getReservedPendingQuantityForMenu(
        int $menuId,
        ?int $excludeTransactionId = null,
        bool $lock = false
    ): int {
        $query = DtPenjualan::query()
            ->join(
                'tr_penjualan_coffeeshop',
                'tr_penjualan_coffeeshop.ID_TR_PENJUALAN',
                '=',
                'dt_penjualan.ID_TR_PENJUALAN',
            )
            ->where('dt_penjualan.ID_MENU_COFFEESHOP', $menuId)
            ->whereIn('tr_penjualan_coffeeshop.STATUS_TR_PENJUALAN', ['pending', 'verified', 'pending_dp_confirmation'])
            ->when(
                $excludeTransactionId !== null,
                fn ($builder) => $builder->where('dt_penjualan.ID_TR_PENJUALAN', '!=', $excludeTransactionId),
            )
            ->selectRaw('COALESCE(SUM(dt_penjualan.JML_ITEM_PENJUALAN), 0) as reserved_qty');

        if ($lock) {
            $query->lockForUpdate();
        }

        return max(0, (int) ($query->value('reserved_qty') ?? 0));
    }

    private function formatCashierOrder(TrPenjualanCoffeeshop $transaksi): array
    {
        $this->ensureCashierOrderAccessible($transaksi);
        $transaksi->loadMissing('detailPenjualan.menu');

        $typeMeta = $this->resolveCashierOrderTypeMeta($transaksi->JENIS_PENJUALAN);
        $items = $transaksi->detailPenjualan
            ->sortBy('ID_DT_PENJUALAN')
            ->map(fn (DtPenjualan $detail): array => $this->formatCashierOrderItem($detail))
            ->values()
            ->all();

        $isPreOrder = $this->isPreOrderTransaction($transaksi);

        $order = [
            'ID_TR_PENJUALAN' => (int) $transaksi->ID_TR_PENJUALAN,
            'ORDER_NUMBER' => $this->formatCashierOrderNumber((int) $transaksi->ID_TR_PENJUALAN),
            'NAMA_PEMBELI' => $transaksi->NAMA_PEMBELI,
            'JENIS_PENJUALAN' => $typeMeta['value'],
            'JENIS_PENJUALAN_KEY' => $typeMeta['key'],
            'JENIS_PENJUALAN_LABEL' => $typeMeta['label'],
            'TGL_TR_PENJUALAN' => $this->formatDateValue($transaksi->TGL_TR_PENJUALAN),
            'TGL_PEMESANAN' => $this->formatDateValue($transaksi->TGL_PEMESANAN),
            'METODE_BAYAR' => $transaksi->METODE_BAYAR,
            'ALAMAT_PEMBELI' => $transaksi->ALAMAT_PEMBELI,
            'DP_PENJUALAN' => round((float) ($transaksi->DP_PENJUALAN ?? 0), 2),
            'TOTAL_PENJUALAN' => round((float) ($transaksi->TOTAL_PENJUALAN ?? 0), 2),
            'POTONGAN_DISKON' => round((float) ($transaksi->POTONGAN_DISKON ?? 0), 2),
            'BUKTI_DP' => $transaksi->BUKTI_DP,
            'BUKTI_DP_URL' => $this->resolvePaymentProofUrl($transaksi->BUKTI_DP),
            'BUKTI_LUNAS' => $transaksi->BUKTI_LUNAS,
            'BUKTI_LUNAS_URL' => $this->resolvePaymentProofUrl($transaksi->BUKTI_LUNAS),
            'TOTAL_ITEM' => array_sum(array_column($items, 'JML_ITEM_PENJUALAN')),
            'STATUS_TR_PENJUALAN' => $transaksi->STATUS_TR_PENJUALAN,
            'STATUS_LABEL' => $this->resolveCashierStatusLabel(
                (string) $transaksi->STATUS_TR_PENJUALAN,
                $isPreOrder,
            ),
            'CAN_VERIFY_ORDER' => $isPreOrder
                && $transaksi->STATUS_TR_PENJUALAN === 'pending',
            'CAN_REJECT_ORDER' => $isPreOrder
                && $transaksi->STATUS_TR_PENJUALAN === 'pending',
            'CAN_VERIFY_PAYMENT' => $isPreOrder
                ? in_array((string) $transaksi->STATUS_TR_PENJUALAN, ['pending_dp_confirmation', 'pending_full_confirmation'], true)
                : $transaksi->STATUS_TR_PENJUALAN === 'pending',
            'CAN_REJECT_PAYMENT' => $isPreOrder
                && in_array((string) $transaksi->STATUS_TR_PENJUALAN, ['pending_dp_confirmation', 'pending_full_confirmation'], true),
            'CAN_COMPLETE_PROCESS' => $isPreOrder
                && $transaksi->STATUS_TR_PENJUALAN === 'processing',
            'CAN_MARK_READY' => $isPreOrder
                && $transaksi->STATUS_TR_PENJUALAN === 'full_payment_confirmed',
            'CAN_MARK_DONE' => $isPreOrder
                && $transaksi->STATUS_TR_PENJUALAN === 'ready',
            'CAN_EDIT' => in_array((string) $transaksi->STATUS_TR_PENJUALAN, ['pending', 'verified', 'paid'], true),
            'detail_penjualan' => $items,
        ];

        return $this->withCashierOrderAliases($order);
    }

    private function formatCashierOrderItem(DtPenjualan $detail): array
    {
        $qty = max(0, (int) ($detail->JML_ITEM_PENJUALAN ?? 0));
        $subtotal = round((float) ($detail->SUBTOTAL_PENJUALAN ?? 0), 2);
        $hargaSatuan = $qty > 0 ? round($subtotal / $qty, 2) : 0;

        $item = [
            'ID_DT_PENJUALAN' => (int) $detail->ID_DT_PENJUALAN,
            'ID_MENU_COFFEESHOP' => $detail->ID_MENU_COFFEESHOP !== null
                ? (int) $detail->ID_MENU_COFFEESHOP
                : null,
            'NAMA_MENU_COFFEESHOP' => $detail->menu?->NAMA_MENU_COFFEESHOP,
            'KATEGORI_MENU' => $detail->menu?->KATEGORI_MENU,
            'LINK_FOTO_MENU' => $detail->menu?->LINK_FOTO_MENU,
            'JML_ITEM_PENJUALAN' => $qty,
            'HARGA_SATUAN' => $hargaSatuan,
            'SUBTOTAL_PENJUALAN' => $subtotal,
            'STATUS_DETAIL' => $this->normalizeDetailStatus($detail->DETAIL_STATUS),
        ];

        return $this->withCashierOrderItemAliases($item);
    }

    private function formatStationOrder(TrPenjualanCoffeeshop $transaksi, string $station): array
    {
        $order = $this->formatCashierOrder($transaksi);
        $filteredItems = array_values(array_filter(
            $order['detail_penjualan'],
            fn (array $item): bool => $this->stationCategoryMatches(
                $item['KATEGORI_MENU'] ?? null,
                $station,
            ),
        ));

        $order['detail_penjualan'] = $filteredItems;
        $order['TOTAL_ITEM'] = array_sum(array_column($filteredItems, 'JML_ITEM_PENJUALAN'));
        $order['TOTAL_PENJUALAN'] = round(
            array_sum(array_column($filteredItems, 'SUBTOTAL_PENJUALAN')),
            2,
        );
        $stationStatus = $this->resolveStationOrderStatus($transaksi, $filteredItems);
        $order['STATUS_TR_PENJUALAN'] = $stationStatus;
        $order['STATUS_LABEL'] = $stationStatus !== null
            ? $this->resolveCashierStatusLabel($stationStatus, $this->isPreOrderTransaction($transaksi))
            : null;
        $order['items'] = $filteredItems;
        $order['statusPenjualan'] = $stationStatus;
        $order['status'] = $stationStatus;
        $order['statusLabel'] = $order['STATUS_LABEL'];
        $order['totalQuantity'] = $order['TOTAL_ITEM'];
        $order['totalPrice'] = $order['TOTAL_PENJUALAN'];

        return $order;
    }

    private function resolveStationOrderStatus(TrPenjualanCoffeeshop $transaksi, array $items): ?string
    {
        if ($items === []) {
            return null;
        }

        $currentStatus = (string) $transaksi->STATUS_TR_PENJUALAN;

        if (
            in_array(
                $currentStatus,
                ['draft', 'pending', 'verified', 'rejected', 'pending_dp_confirmation', 'pending_full_confirmation', 'full_payment_confirmed', 'expired'],
                true,
            )
        ) {
            return null;
        }

        $detailStatuses = collect($items)
            ->map(fn (array $item): string => $this->normalizeDetailStatus($item['STATUS_DETAIL'] ?? $item['DETAIL_STATUS'] ?? null))
            ->values();
        $allCompleted = $detailStatuses->every(
            fn (string $status): bool => $status === self::DETAIL_STATUS_COMPLETED,
        );

        if ($allCompleted) {
            if ($this->isPreOrderTransaction($transaksi)) {
                return in_array($currentStatus, ['awaiting_full_payment', 'full_payment_confirmed', 'ready', 'done'], true)
                    ? $currentStatus
                    : null;
            }

            return in_array($currentStatus, ['ready', 'done'], true)
                ? $currentStatus
                : null;
        }

        $hasQueued = $detailStatuses->contains(self::DETAIL_STATUS_QUEUED);
        $hasProcessing = $detailStatuses->contains(self::DETAIL_STATUS_PROCESSING);
        $hasCompleted = $detailStatuses->contains(self::DETAIL_STATUS_COMPLETED);

        if ($hasProcessing || ($hasQueued && $hasCompleted)) {
            return 'processing';
        }

        if ($hasQueued) {
            return $this->isPreOrderTransaction($transaksi) ? 'paid_dp' : 'paid';
        }

        return null;
    }

    private function normalizeDetailStatus(?string $value, string $fallback = self::DETAIL_STATUS_QUEUED): string
    {
        $normalizedValue = Str::lower(trim((string) $value));

        return in_array(
            $normalizedValue,
            [self::DETAIL_STATUS_QUEUED, self::DETAIL_STATUS_PROCESSING, self::DETAIL_STATUS_COMPLETED],
            true,
        )
            ? $normalizedValue
            : $fallback;
    }

    private function normalizeStationKey(?string $station): string
    {
        $normalizedStation = Str::lower(trim((string) $station));

        return in_array($normalizedStation, ['kitchen', 'barista', 'waiter'], true)
            ? $normalizedStation
            : '';
    }

    private function applyStationMenuCategoryFilter(mixed $builder, string $station): void
    {
        if ($station === 'waiter') {
            return;
        }

        if ($station === 'barista') {
            $builder->where(function ($query): void {
                $query
                    ->whereRaw("LOWER(COALESCE(KATEGORI_MENU, '')) like '%minum%'")
                    ->orWhereRaw("LOWER(COALESCE(KATEGORI_MENU, '')) like '%drink%'")
                    ->orWhereRaw("LOWER(COALESCE(KATEGORI_MENU, '')) like '%beverage%'");
            });

            return;
        }

        $builder->where(function ($query): void {
            $query->whereNull('KATEGORI_MENU')
                ->orWhereRaw("TRIM(COALESCE(KATEGORI_MENU, '')) = ''")
                ->orWhere(function ($nestedQuery): void {
                    $nestedQuery
                        ->whereRaw("LOWER(COALESCE(KATEGORI_MENU, '')) not like '%minum%'")
                        ->whereRaw("LOWER(COALESCE(KATEGORI_MENU, '')) not like '%drink%'")
                        ->whereRaw("LOWER(COALESCE(KATEGORI_MENU, '')) not like '%beverage%'");
                });
        });
    }

    private function stationCategoryMatches(?string $category, string $station): bool
    {
        if ($station === 'waiter') {
            return true;
        }

        $normalizedCategory = Str::lower(trim((string) $category));
        $isDrink = str_contains($normalizedCategory, 'minum')
            || str_contains($normalizedCategory, 'drink')
            || str_contains($normalizedCategory, 'beverage');

        return $station === 'barista' ? $isDrink : ! $isDrink;
    }

    private function resolveCashierStatusLabel(string $status, bool $isPreOrder = false): string
    {
        return match (Str::lower(trim($status))) {
            'pending' => $isPreOrder ? 'Menunggu Verifikasi' : 'Menunggu Pembayaran',
            'verified' => $isPreOrder ? 'Menunggu Pembayaran DP' : 'Terverifikasi',
            'rejected' => $isPreOrder ? 'Pre Order Ditolak' : 'Ditolak',
            'pending_dp_confirmation' => 'Menunggu Konfirmasi DP',
            'paid_dp' => 'DP Dibayar',
            'paid' => 'Sudah Dibayar',
            'processing' => 'Sedang Diproses',
            'awaiting_full_payment' => 'Menunggu Pembayaran Lunas',
            'pending_full_confirmation' => 'Menunggu Konfirmasi Pelunasan',
            'full_payment_confirmed' => 'Pelunasan Terkonfirmasi',
            'ready' => $isPreOrder ? 'Siap Diantar / Diambil' : 'Siap Disajikan',
            'done' => $isPreOrder ? 'Sudah Diambil' : 'Selesai',
            'expired' => 'Kedaluwarsa',
            default => 'Tidak Diketahui',
        };
    }

    private function resolveCashierOrderTypeMeta(?string $value): array
    {
        $normalizedValue = $this->normalizeCashierOrderType($value, 'dine in');

        return match ($normalizedValue) {
            'pre order' => [
                'key' => 'pre_order',
                'value' => 'pre order',
                'label' => 'Pre-Order',
            ],
            default => [
                'key' => 'dine_in',
                'value' => 'dine in',
                'label' => 'Dine In',
            ],
        };
    }

    private function formatCashierOrderNumber(int $transactionId): string
    {
        return 'TRX-' . str_pad((string) $transactionId, 4, '0', STR_PAD_LEFT);
    }

    private function resolveScheduledOrderDate(
        ?string $orderType,
        array $payload,
        ?TrPenjualanCoffeeshop $existingTransaction = null,
        bool $requireExplicitForPreOrder = false
    ): string {
        $today = CarbonImmutable::today();
        $normalizedOrderType = $this->normalizeCashierOrderType($orderType, 'dine in');

        if ($normalizedOrderType !== 'pre order') {
            return $today->toDateString();
        }

        $rawDate = trim((string) ($payload['TGL_PEMESANAN'] ?? ''));

        if (
            $rawDate === ''
            && $existingTransaction instanceof TrPenjualanCoffeeshop
            && ! array_key_exists('TGL_PEMESANAN', $payload)
            && ! $requireExplicitForPreOrder
        ) {
            $rawDate = (string) ($this->formatDateValue($existingTransaction->TGL_PEMESANAN) ?? '');
        }

        if ($rawDate === '') {
            $this->throwException('Tanggal pre order wajib diisi.', 422, [
                'TGL_PEMESANAN' => [
                    sprintf(
                        'Pilih tanggal pre order antara %s sampai %s.',
                        $today->addDays(self::PRE_ORDER_MIN_DAYS_AHEAD)->toDateString(),
                        $today->addDays(self::PRE_ORDER_MAX_DAYS_AHEAD)->toDateString(),
                    ),
                ],
            ]);
        }

        try {
            $requestedDate = CarbonImmutable::createFromFormat('Y-m-d', $rawDate);
        } catch (\Throwable) {
            $this->throwException('Format tanggal pre order tidak valid.', 422, [
                'TGL_PEMESANAN' => ['Gunakan format tanggal YYYY-MM-DD.'],
            ]);
        }

        if (! $requestedDate instanceof CarbonImmutable) {
            $this->throwException('Format tanggal pre order tidak valid.', 422, [
                'TGL_PEMESANAN' => ['Gunakan format tanggal YYYY-MM-DD.'],
            ]);
        }

        $minimumDate = $today->addDays(self::PRE_ORDER_MIN_DAYS_AHEAD);
        $maximumDate = $today->addDays(self::PRE_ORDER_MAX_DAYS_AHEAD);

        if ($requestedDate->lt($minimumDate) || $requestedDate->gt($maximumDate)) {
            $this->throwException('Tanggal pre order berada di luar rentang yang diizinkan.', 422, [
                'TGL_PEMESANAN' => [
                    sprintf(
                        'Pilih tanggal pre order antara %s sampai %s.',
                        $minimumDate->toDateString(),
                        $maximumDate->toDateString(),
                    ),
                ],
            ]);
        }

        return $requestedDate->toDateString();
    }

    private function normalizeCashierOrderType(?string $value, string $fallback = 'dine in'): string
    {
        $normalizedValue = Str::lower(trim((string) $value));

        if ($normalizedValue === '') {
            return $fallback;
        }

        $normalizedValue = str_replace(['_', '-'], ' ', $normalizedValue);
        $normalizedValue = preg_replace('/\s+/', ' ', $normalizedValue) ?? $normalizedValue;

        return match ($normalizedValue) {
            'dinein', 'dine in' => 'dine in',
            'preorder', 'pre order' => 'pre order',
            default => $normalizedValue,
        };
    }

    private function isPreOrderTransaction(TrPenjualanCoffeeshop $transaksi): bool
    {
        return $this->normalizeCashierOrderType($transaksi->JENIS_PENJUALAN, 'dine in') === 'pre order';
    }

    private function ensureCashierOrderAccessible(TrPenjualanCoffeeshop $transaksi): void
    {
        if ($transaksi->STATUS_TR_PENJUALAN === 'draft') {
            $this->throwException('Pesanan belum masuk ke antrian kasir.', 404);
        }
    }

    private function ensureCashierOrderEditable(TrPenjualanCoffeeshop $transaksi): void
    {
        $this->ensureCashierOrderAccessible($transaksi);

        if (! in_array((string) $transaksi->STATUS_TR_PENJUALAN, ['pending', 'verified', 'paid'], true)) {
            $this->throwException('Pesanan ini sudah tidak bisa diubah.', 409, [
                'STATUS_TR_PENJUALAN' => $transaksi->STATUS_TR_PENJUALAN,
            ]);
        }
    }

    private function syncCashierOrderItems(TrPenjualanCoffeeshop $transaksi, array $payload): void
    {
        $normalizedItems = collect($payload['items'] ?? [])
            ->map(function (mixed $item): array {
                return [
                    'menu_id' => (int) ($item['ID_MENU_COFFEESHOP'] ?? 0),
                    'qty' => (int) ($item['JML_ITEM_PENJUALAN'] ?? 0),
                ];
            })
            ->filter(fn (array $item): bool => $item['menu_id'] > 0 && $item['qty'] > 0)
            ->groupBy('menu_id')
            ->map(function ($group, $menuId): array {
                return [
                    'menu_id' => (int) $menuId,
                    'qty' => (int) $group->sum('qty'),
                ];
            })
            ->values();

        if ($normalizedItems->isEmpty()) {
            $this->throwException('Pesanan harus memiliki minimal satu item.', 422);
        }

        $menuIds = $normalizedItems->pluck('menu_id')->unique()->values();
        $menus = MenuCoffeeshop::query()
            ->notDeleted()
            ->with('detailPromo.promo', 'resep.bahanBaku')
            ->whereIn('ID_MENU_COFFEESHOP', $menuIds)
            ->get()
            ->keyBy('ID_MENU_COFFEESHOP');

        if ($menus->count() !== $menuIds->count()) {
            $this->throwException('Ada menu pada pesanan yang tidak ditemukan.', 404);
        }

        $existingDetails = $transaksi->detailPenjualan()->get();
        $existingQtyMap = $existingDetails
            ->groupBy('ID_MENU_COFFEESHOP')
            ->map(fn ($group): int => (int) $group->sum('JML_ITEM_PENJUALAN'));
        $newQtyMap = $normalizedItems
            ->groupBy('menu_id')
            ->map(fn ($group): int => (int) $group->sum('qty'));
        $affectedMenuIds = $menuIds
            ->merge($existingQtyMap->keys())
            ->unique()
            ->values();

        if (in_array((string) $transaksi->STATUS_TR_PENJUALAN, ['paid', 'paid_dp'], true)) {
            $this->applyPaidCashierOrderStockDelta(
                $affectedMenuIds,
                $existingQtyMap,
                $newQtyMap,
                $menus,
            );
        } else {
            $this->validatePendingCashierOrderStockAvailability(
                $transaksi,
                $normalizedItems,
                $menus,
            );
        }

        $transaksi->detailPenjualan()->delete();

        $totalPenjualan = 0.0;
        $potonganDiskon = 0.0;

        foreach ($normalizedItems as $item) {
            $menu = $menus->get($item['menu_id']);

            if (! $menu instanceof MenuCoffeeshop) {
                $this->throwException('Ada menu pada pesanan yang tidak ditemukan.', 404);
            }

            $pricing = $this->resolveMenuPricing($menu);
            $lineSubtotal = round($pricing['final_price'] * $item['qty'], 2);
            $lineDiscount = round($pricing['discount_value'] * $item['qty'], 2);

            DtPenjualan::create([
                'ID_TR_PENJUALAN' => $transaksi->ID_TR_PENJUALAN,
                'ID_MENU_COFFEESHOP' => $menu->ID_MENU_COFFEESHOP,
                'ID_PROMO' => $pricing['promo_id'],
                'JML_ITEM_PENJUALAN' => $item['qty'],
                'SUBTOTAL_PENJUALAN' => $lineSubtotal,
                'DETAIL_STATUS' => self::DETAIL_STATUS_QUEUED,
            ]);

            $totalPenjualan += $lineSubtotal;
            $potonganDiskon += $lineDiscount;
        }

        $resolvedTotalPenjualan = round($totalPenjualan, 2);
        $resolvedDownPayment = round((float) ($payload['DP_PENJUALAN'] ?? $transaksi->DP_PENJUALAN ?? 0), 2);
        $resolvedOrderType = $this->normalizeCashierOrderType(
            $payload['JENIS_PENJUALAN'] ?? $transaksi->JENIS_PENJUALAN ?? 'dine in',
        );
        $resolvedScheduledDate = $this->resolveScheduledOrderDate(
            $resolvedOrderType,
            $payload,
            $transaksi,
        );

        $transaksi->update([
            'NAMA_PEMBELI' => $payload['NAMA_PEMBELI'] ?? $transaksi->NAMA_PEMBELI ?? 'Pelanggan',
            'JENIS_PENJUALAN' => $resolvedOrderType,
            'TGL_PEMESANAN' => $resolvedScheduledDate,
            'METODE_BAYAR' => array_key_exists('METODE_BAYAR', $payload)
                ? ($payload['METODE_BAYAR'] ?: null)
                : $transaksi->METODE_BAYAR,
            'ALAMAT_PEMBELI' => $payload['ALAMAT_PEMBELI'] ?? $transaksi->ALAMAT_PEMBELI,
            'DP_PENJUALAN' => min(max(0, $resolvedDownPayment), $resolvedTotalPenjualan),
            'BUKTI_DP' => array_key_exists('BUKTI_DP', $payload)
                ? ($payload['BUKTI_DP'] ?: null)
                : $transaksi->BUKTI_DP,
            'BUKTI_LUNAS' => array_key_exists('BUKTI_LUNAS', $payload)
                ? ($payload['BUKTI_LUNAS'] ?: null)
                : $transaksi->BUKTI_LUNAS,
            'TOTAL_PENJUALAN' => $resolvedTotalPenjualan,
            'POTONGAN_DISKON' => round($potonganDiskon, 2),
        ]);
    }

    private function completeCashierOrderPaymentOnCreate(TrPenjualanCoffeeshop $transaksi, array $payload): void
    {
        $currentStatus = (string) $transaksi->STATUS_TR_PENJUALAN;

        if ($currentStatus !== 'pending') {
            $this->throwException('Pesanan ini belum bisa diproses sebagai pembayaran langsung.', 409, [
                'STATUS_TR_PENJUALAN' => $currentStatus,
            ]);
        }

        $this->deductStockForCashierOrderPayment($transaksi);

        $transaksi->update([
            'METODE_BAYAR' => $payload['METODE_BAYAR'] ?? $transaksi->METODE_BAYAR,
            'STATUS_TR_PENJUALAN' => $this->isPreOrderTransaction($transaksi) ? 'paid_dp' : 'paid',
        ]);
        $this->markTransactionDetailsAsQueued($transaksi);
    }

    private function markTransactionDetailsAsQueued(TrPenjualanCoffeeshop $transaksi): void
    {
        $transaksi->detailPenjualan()->update([
            'DETAIL_STATUS' => self::DETAIL_STATUS_QUEUED,
        ]);
    }

    private function validatePendingCashierOrderStockAvailability(
        TrPenjualanCoffeeshop $transaksi,
        Collection $normalizedItems,
        Collection $menus
    ): void {
        foreach ($normalizedItems as $item) {
            $menuId = (int) ($item['menu_id'] ?? 0);
            $qty = (int) ($item['qty'] ?? 0);

            if ($menuId <= 0 || $qty <= 0) {
                $this->throwException('Ada item pesanan dengan jumlah tidak valid.', 409);
            }

            $stockRecord = $this->lockLatestStockRecord($menuId);
            $menuName = $menus->get($menuId)?->NAMA_MENU_COFFEESHOP ?? ('ID ' . $menuId);
            $excludedTransactionId = in_array((string) $transaksi->STATUS_TR_PENJUALAN, ['pending', 'verified', 'pending_dp_confirmation'], true)
                ? (int) $transaksi->ID_TR_PENJUALAN
                : null;

            if (! $stockRecord instanceof StokMenu) {
                $this->throwException(
                    sprintf('Stok menu "%s" belum tersedia.', $menuName),
                    409,
                );
            }

            $currentStock = (int) ($stockRecord->JML_STOK_MENU ?? 0);
            $reservedPendingStock = $this->getReservedPendingQuantityForMenu(
                $menuId,
                $excludedTransactionId,
                true,
            );
            $availableStock = max(0, $currentStock - $reservedPendingStock);

            if ($availableStock < $qty) {
                $this->throwException(
                    sprintf('Stok menu "%s" tidak mencukupi.', $menuName),
                    409,
                    [
                        'stok_tersedia' => $availableStock,
                        'qty_diminta' => $qty,
                    ],
                );
            }
        }
    }

    private function applyPaidCashierOrderStockDelta(
        Collection $affectedMenuIds,
        Collection $existingQtyMap,
        Collection $newQtyMap,
        Collection $menus
    ): void {
        foreach ($affectedMenuIds as $affectedMenuId) {
            $menuId = (int) $affectedMenuId;
            $previousQty = (int) ($existingQtyMap->get($menuId) ?? 0);
            $nextQty = (int) ($newQtyMap->get($menuId) ?? 0);
            $qtyDelta = $nextQty - $previousQty;

            if ($qtyDelta === 0) {
                continue;
            }

            $stockRecord = $this->lockLatestStockRecord($menuId, $qtyDelta < 0);
            $menuName = $menus->get($menuId)?->NAMA_MENU_COFFEESHOP ?? ('ID ' . $menuId);

            if (! $stockRecord instanceof StokMenu) {
                $this->throwException(
                    sprintf('Stok menu "%s" belum tersedia.', $menuName),
                    409,
                );
            }

            $currentStock = (int) ($stockRecord->JML_STOK_MENU ?? 0);

            if ($qtyDelta > 0 && $currentStock < $qtyDelta) {
                $this->throwException(
                    sprintf('Stok menu "%s" tidak mencukupi.', $menuName),
                    409,
                    [
                        'stok_tersedia' => $currentStock,
                        'qty_diminta' => $qtyDelta,
                    ],
                );
            }

            $stockRecord->JML_STOK_MENU = $currentStock - $qtyDelta;
            $stockRecord->save();

            $menu = $menus->get($menuId);

            if ($menu instanceof MenuCoffeeshop) {
                $this->adjustRecipeIngredientStockForMenu($menu, $qtyDelta);
            }
        }
    }

    private function deductStockForCashierOrderPayment(TrPenjualanCoffeeshop $transaksi): void
    {
        $details = $transaksi->detailPenjualan()
            ->with('menu.resep.bahanBaku')
            ->orderBy('ID_DT_PENJUALAN')
            ->get();

        if ($details->isEmpty()) {
            $this->throwException('Pesanan harus memiliki minimal satu item.', 422);
        }

        foreach ($details as $detail) {
            $menuId = (int) ($detail->ID_MENU_COFFEESHOP ?? 0);
            $qty = (int) ($detail->JML_ITEM_PENJUALAN ?? 0);
            $menuName = $detail->menu?->NAMA_MENU_COFFEESHOP ?? ('ID ' . $menuId);

            if ($menuId <= 0 || $qty <= 0) {
                $this->throwException('Ada item pesanan dengan jumlah tidak valid.', 409);
            }

            $stockRecord = $this->lockLatestStockRecord($menuId);

            if (! $stockRecord instanceof StokMenu) {
                $this->throwException(
                    sprintf('Stok menu "%s" belum tersedia.', $menuName),
                    409,
                );
            }

            $currentStock = (int) ($stockRecord->JML_STOK_MENU ?? 0);

            if ($currentStock < $qty) {
                $this->throwException(
                    sprintf('Stok menu "%s" tidak mencukupi.', $menuName),
                    409,
                    [
                        'stok_tersedia' => $currentStock,
                        'qty_diminta' => $qty,
                    ],
                );
            }

            $stockRecord->JML_STOK_MENU = $currentStock - $qty;
            $stockRecord->save();

            if ($detail->menu instanceof MenuCoffeeshop) {
                $this->adjustRecipeIngredientStockForMenu($detail->menu, $qty);
            }
        }
    }

    private function adjustRecipeIngredientStockForMenu(MenuCoffeeshop $menu, int $qtyDelta): void
    {
        if ($qtyDelta === 0) {
            return;
        }

        $menu->loadMissing('resep.bahanBaku');

        if ($menu->resep->isEmpty()) {
            return;
        }

        $ingredientUsageMap = [];

        foreach ($menu->resep as $resep) {
            if (! $resep instanceof DtResep) {
                continue;
            }

            $bahanBaku = $resep->bahanBaku;

            if (! $bahanBaku instanceof MstBahanBaku) {
                $this->throwException(
                    sprintf(
                        'Bahan baku untuk menu "%s" tidak ditemukan.',
                        $menu->NAMA_MENU_COFFEESHOP
                    ),
                    409,
                );
            }

            $usagePerMenu = $this->convertRecipeQuantityToStockUnit(
                $bahanBaku,
                (float) ($resep->KUANTITI_BAHAN_RESEP ?? 0),
                $resep->SATUAN_BAHAN_RESEP,
            );

            if ($usagePerMenu <= 0) {
                continue;
            }

            $ingredientUsageMap[(int) $bahanBaku->ID_BAHAN_BAKU] = (
                $ingredientUsageMap[(int) $bahanBaku->ID_BAHAN_BAKU] ?? 0.0
            ) + ($usagePerMenu * $qtyDelta);
        }

        foreach ($ingredientUsageMap as $bahanBakuId => $usageDelta) {
            if (abs($usageDelta) < 0.0000001) {
                continue;
            }

            $bahanBaku = MstBahanBaku::query()
                ->notDeleted()
                ->where('ID_BAHAN_BAKU', $bahanBakuId)
                ->lockForUpdate()
                ->first();

            if (! $bahanBaku instanceof MstBahanBaku) {
                $this->throwException(
                    sprintf(
                        'Bahan baku untuk menu "%s" tidak ditemukan.',
                        $menu->NAMA_MENU_COFFEESHOP
                    ),
                    409,
                );
            }

            $this->applyIngredientStockDelta(
                $bahanBaku,
                round($usageDelta * -1, 4),
                $menu->NAMA_MENU_COFFEESHOP,
            );
        }
    }

    private function convertRecipeQuantityToStockUnit(
        MstBahanBaku $bahanBaku,
        float $recipeQuantity,
        ?string $recipeUnit
    ): float {
        $recipeMeasurement = $this->measurementMeta($recipeUnit);
        $stockMeasurement = $this->measurementMeta($bahanBaku->SATUAN_BAHAN_BAKU);

        if ($recipeMeasurement['base_unit'] !== $stockMeasurement['base_unit']) {
            $this->throwException(
                sprintf(
                    'Satuan resep "%s" tidak kompatibel dengan satuan stok "%s" untuk bahan "%s".',
                    $recipeUnit,
                    $bahanBaku->SATUAN_BAHAN_BAKU,
                    $bahanBaku->NAMA_BAHAN
                ),
                409,
            );
        }

        $baseQuantity = $recipeQuantity * $recipeMeasurement['multiplier'];

        return $baseQuantity / $stockMeasurement['multiplier'];
    }

    private function applyIngredientStockDelta(
        MstBahanBaku $bahanBaku,
        float $delta,
        string $menuName
    ): void {
        if (abs($delta) < 0.0000001) {
            return;
        }

        $stokSaatIni = (float) ($bahanBaku->KUANTITI_STOK_BAHAN ?? 0);
        $stokBaru = round($stokSaatIni + $delta, 4);

        if ($stokBaru < 0) {
            $this->throwException(
                sprintf(
                    'Stok bahan "%s" tidak mencukupi untuk memproses menu "%s".',
                    $bahanBaku->NAMA_BAHAN,
                    $menuName
                ),
                409,
                [
                    'stok_bahan_tersedia' => $stokSaatIni,
                    'satuan_bahan' => $bahanBaku->SATUAN_BAHAN_BAKU,
                ],
            );
        }

        $bahanBaku->update([
            'KUANTITI_STOK_BAHAN' => $stokBaru,
        ]);
    }

    private function measurementMeta(?string $unit): array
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
            'base_unit' => $normalizedUnit === '' ? 'unit' : $normalizedUnit,
            'multiplier' => 1.0,
        ];
    }

    private function lockLatestStockRecord(int $menuId, bool $createIfMissing = false): ?StokMenu
    {
        $stockRecord = StokMenu::query()
            ->where('ID_MENU_COFFEESHOP', $menuId)
            ->whereDate('TGL_STOK_MENU', '<=', now()->toDateString())
            ->orderByDesc('TGL_STOK_MENU')
            ->orderByDesc('ID_STOK_MENU')
            ->lockForUpdate()
            ->first();

        if ($stockRecord instanceof StokMenu || ! $createIfMissing) {
            return $stockRecord;
        }

        return StokMenu::create([
            'ID_MENU_COFFEESHOP' => $menuId,
            'TGL_STOK_MENU' => now()->toDateString(),
            'JML_STOK_MENU' => 0,
        ]);
    }

    private function formatTransaction(TrPenjualanCoffeeshop $transaksi): array
    {
        $typeMeta = $this->resolveCashierOrderTypeMeta($transaksi->JENIS_PENJUALAN);
        $isPreOrder = $this->isPreOrderTransaction($transaksi);

        $transaction = [
            'ID_TR_PENJUALAN' => (int) $transaksi->ID_TR_PENJUALAN,
            'ORDER_NUMBER' => $this->formatCashierOrderNumber((int) $transaksi->ID_TR_PENJUALAN),
            'ID_JADWAL_COFFEESHOP' => $transaksi->ID_JADWAL_COFFEESHOP !== null
                ? (int) $transaksi->ID_JADWAL_COFFEESHOP
                : null,
            'ID_DISKON' => $transaksi->ID_DISKON !== null ? (int) $transaksi->ID_DISKON : null,
            'TGL_TR_PENJUALAN' => $this->formatDateValue($transaksi->TGL_TR_PENJUALAN),
            'TGL_PEMESANAN' => $this->formatDateValue($transaksi->TGL_PEMESANAN),
            'NAMA_PEMBELI' => $transaksi->NAMA_PEMBELI,
            'JENIS_PENJUALAN' => $typeMeta['value'],
            'JENIS_PENJUALAN_KEY' => $typeMeta['key'],
            'JENIS_PENJUALAN_LABEL' => $typeMeta['label'],
            'METODE_BAYAR' => $transaksi->METODE_BAYAR,
            'ALAMAT_PEMBELI' => $transaksi->ALAMAT_PEMBELI,
            'DP_PENJUALAN' => round((float) ($transaksi->DP_PENJUALAN ?? 0), 2),
            'BUKTI_DP' => $transaksi->BUKTI_DP,
            'BUKTI_DP_URL' => $this->resolvePaymentProofUrl($transaksi->BUKTI_DP),
            'BUKTI_LUNAS' => $transaksi->BUKTI_LUNAS,
            'BUKTI_LUNAS_URL' => $this->resolvePaymentProofUrl($transaksi->BUKTI_LUNAS),
            'TOTAL_PENJUALAN' => round((float) ($transaksi->TOTAL_PENJUALAN ?? 0), 2),
            'POTONGAN_DISKON' => round((float) ($transaksi->POTONGAN_DISKON ?? 0), 2),
            'session_token' => $transaksi->SESSION_TOKEN,
            'STATUS_TR_PENJUALAN' => $transaksi->STATUS_TR_PENJUALAN,
            'STATUS_LABEL' => $this->resolveCashierStatusLabel(
                (string) $transaksi->STATUS_TR_PENJUALAN,
                $isPreOrder,
            ),
        ];

        return $this->withTransactionAliases($transaction);
    }

    private function withTransactionAliases(array $transaction): array
    {
        return $transaction + [
            'transactionId' => $transaction['ID_TR_PENJUALAN'] ?? null,
            'orderNumber' => $transaction['ORDER_NUMBER'] ?? null,
            'scheduleId' => $transaction['ID_JADWAL_COFFEESHOP'] ?? null,
            'discountId' => $transaction['ID_DISKON'] ?? null,
            'transactionDate' => $transaction['TGL_TR_PENJUALAN'] ?? null,
            'submittedAt' => $transaction['TGL_PEMESANAN'] ?? null,
            'customerName' => $transaction['NAMA_PEMBELI'] ?? null,
            'orderType' => $transaction['JENIS_PENJUALAN_KEY'] ?? $transaction['JENIS_PENJUALAN'] ?? null,
            'orderTypeValue' => $transaction['JENIS_PENJUALAN'] ?? null,
            'orderTypeLabel' => $transaction['JENIS_PENJUALAN_LABEL'] ?? null,
            'type' => $transaction['JENIS_PENJUALAN_KEY'] ?? $transaction['JENIS_PENJUALAN'] ?? null,
            'typeLabel' => $transaction['JENIS_PENJUALAN_LABEL'] ?? null,
            'paymentMethod' => $transaction['METODE_BAYAR'] ?? null,
            'address' => $transaction['ALAMAT_PEMBELI'] ?? null,
            'notes' => $transaction['ALAMAT_PEMBELI'] ?? null,
            'downPayment' => $transaction['DP_PENJUALAN'] ?? null,
            'paymentProofDp' => $transaction['BUKTI_DP'] ?? null,
            'paymentProofDpUrl' => $transaction['BUKTI_DP_URL'] ?? null,
            'paymentProofLunas' => $transaction['BUKTI_LUNAS'] ?? null,
            'paymentProofLunasUrl' => $transaction['BUKTI_LUNAS_URL'] ?? null,
            'totalPrice' => $transaction['TOTAL_PENJUALAN'] ?? null,
            'discountAmount' => $transaction['POTONGAN_DISKON'] ?? null,
            'sessionToken' => $transaction['session_token'] ?? null,
            'statusPenjualan' => $transaction['STATUS_TR_PENJUALAN'] ?? null,
            'status' => $transaction['STATUS_TR_PENJUALAN'] ?? null,
            'statusLabel' => $transaction['STATUS_LABEL'] ?? null,
        ];
    }

    private function withCashierOrderAliases(array $order): array
    {
        return $this->withTransactionAliases($order) + [
            'id' => $order['ID_TR_PENJUALAN'] ?? null,
            'totalQuantity' => $order['TOTAL_ITEM'] ?? 0,
            'canVerifyOrder' => (bool) ($order['CAN_VERIFY_ORDER'] ?? false),
            'canRejectOrder' => (bool) ($order['CAN_REJECT_ORDER'] ?? false),
            'canVerifyPayment' => (bool) ($order['CAN_VERIFY_PAYMENT'] ?? false),
            'canRejectPayment' => (bool) ($order['CAN_REJECT_PAYMENT'] ?? false),
            'canCompleteProcess' => (bool) ($order['CAN_COMPLETE_PROCESS'] ?? false),
            'canMarkReady' => (bool) ($order['CAN_MARK_READY'] ?? false),
            'canMarkDone' => (bool) ($order['CAN_MARK_DONE'] ?? false),
            'canEdit' => (bool) ($order['CAN_EDIT'] ?? false),
            'items' => $order['detail_penjualan'] ?? [],
        ];
    }

    private function withCashierOrderItemAliases(array $item): array
    {
        return $item + [
            'id' => $item['ID_DT_PENJUALAN'] ?? null,
            'menuId' => $item['ID_MENU_COFFEESHOP'] ?? null,
            'name' => $item['NAMA_MENU_COFFEESHOP'] ?? null,
            'category' => $item['KATEGORI_MENU'] ?? null,
            'image' => $item['LINK_FOTO_MENU'] ?? null,
            'qty' => $item['JML_ITEM_PENJUALAN'] ?? 0,
            'unitPrice' => $item['HARGA_SATUAN'] ?? 0,
            'lineTotal' => $item['SUBTOTAL_PENJUALAN'] ?? 0,
            'detailStatus' => $item['STATUS_DETAIL'] ?? null,
        ];
    }

    private function formatDateValue(mixed $value): ?string
    {
        if ($value instanceof DateTimeInterface) {
            return $value->format('Y-m-d');
        }

        if (is_string($value) && $value !== '') {
            return substr($value, 0, 10);
        }

        return null;
    }

    private function resolvePaymentProofValue(array $payload, string $fieldName, mixed $currentValue = null): mixed
    {
        if (! array_key_exists($fieldName, $payload)) {
            return $currentValue;
        }

        $value = $payload[$fieldName];

        if ($value instanceof UploadedFile) {
            return $value->storePublicly(self::PAYMENT_PROOF_DIRECTORY, 'public');
        }

        if (is_string($value)) {
            $normalizedValue = trim($value);
            return $normalizedValue !== '' ? $normalizedValue : null;
        }

        return null;
    }

    private function requiresPaymentProof(array $payload): bool
    {
        $paymentMethod = strtolower(trim((string) ($payload['METODE_BAYAR'] ?? '')));

        return in_array($paymentMethod, ['qris', 'transfer'], true);
    }

    public function streamPaymentProof(
        TrPenjualanCoffeeshop $transaksi,
        string $proofType,
    ): StreamedResponse|BinaryFileResponse
    {
        $normalizedProofType = strtolower(trim($proofType));

        if (! in_array($normalizedProofType, ['dp', 'lunas'], true)) {
            $this->throwException('Jenis bukti pembayaran tidak valid.', 404);
        }

        $proofPath = $normalizedProofType === 'lunas'
            ? (string) ($transaksi->BUKTI_LUNAS ?? '')
            : (string) ($transaksi->BUKTI_DP ?? '');

        $proofPath = trim($proofPath);

        if ($proofPath === '') {
            $this->throwException('Bukti pembayaran tidak tersedia.', 404);
        }

        if (filter_var($proofPath, FILTER_VALIDATE_URL)) {
            return redirect()->away($proofPath);
        }

        if (! Storage::disk('public')->exists($proofPath)) {
            $this->throwException('File bukti pembayaran tidak ditemukan.', 404);
        }

        return Storage::disk('public')->response(
            $proofPath,
            basename($proofPath),
            [
                'Cache-Control' => 'private, max-age=300',
            ],
        );
    }

    private function resolvePaymentProofUrl(mixed $value): ?string
    {
        $normalizedValue = is_string($value) ? trim($value) : '';

        if ($normalizedValue === '') {
            return null;
        }

        if (filter_var($normalizedValue, FILTER_VALIDATE_URL)) {
            return $normalizedValue;
        }

        if (Storage::disk('public')->exists($normalizedValue)) {
            return Storage::disk('public')->url($normalizedValue);
        }

        return null;
    }

    private function throwException(string $message, int $code = 400, ?array $errors = null): void
    {
        if ($errors !== null) {
            throw new \Exception(json_encode([
                'message' => $message,
                'errors' => $errors,
            ]), $code);
        }

        throw new \Exception($message, $code);
    }
}
