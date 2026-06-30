<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Requests\Coffeeshop\AddToCartPenjualanCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\CheckoutPenjualanCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\ConfirmPaymentPenjualanCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\MenuPenjualanCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\ScanQrPenjualanCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\SessionTokenPenjualanCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\UpdateCartPenjualanCoffeeshopRequest;
use App\Models\KeranjangCoffeeshop;
use App\Models\TrPenjualanCoffeeshop;
use App\Services\Coffeeshop\PenjualanService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TrPenjualanCoffeeshopController extends Controller
{
    private const CUSTOMER_PAYMENT_METHODS = ['Tunai', 'QRIS', 'Transfer'];

    public function __construct(
        private readonly PenjualanService $penjualanService,
    ) {
    }

    public function scanQr(ScanQrPenjualanCoffeeshopRequest $request): JsonResponse
    {
        $transaksi = $this->penjualanService->createSession($request->validated());

        return response()->json([
            'success' => true,
            'message' => 'Session pelanggan berhasil dibuat.',
            'data' => [
                'transaksi' => $transaksi,
            ],
        ], 201);
    }

    public function menu(MenuPenjualanCoffeeshopRequest $request): JsonResponse
    {
        $validated = $request->validated();

        try {
            $transaksi = $this->penjualanService->resolveAccessibleTransaction($validated['session_token'], true);
            $data = $this->penjualanService->menuData(
                $transaksi,
                $validated['search'] ?? null,
                $request->boolean('available_only', true),
            );
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Menu pelanggan berhasil ditampilkan.',
            'data' => $data,
        ]);
    }

    public function addToCart(AddToCartPenjualanCoffeeshopRequest $request): JsonResponse
    {
        $validated = $request->validated();

        try {
            $transaksi = $this->penjualanService->resolveAccessibleTransaction($validated['session_token'], true);
            $cartSummary = $this->penjualanService->addToCart(
                $transaksi,
                (int) $validated['ID_MENU_COFFEESHOP'],
                (int) $validated['JML_ITEM_KERANJANG'],
            );
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Menu berhasil ditambahkan ke keranjang.',
            'data' => $cartSummary,
        ], 201);
    }

    public function promos(SessionTokenPenjualanCoffeeshopRequest $request): JsonResponse
    {
        try {
            $transaksi = $this->penjualanService->resolveAccessibleTransaction(
                (string) $request->validated()['session_token'],
                true,
            );
            $data = $this->penjualanService->customerPromoData($transaksi);
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Promo pelanggan berhasil ditampilkan.',
            'data' => $data,
        ]);
    }

    public function viewCart(SessionTokenPenjualanCoffeeshopRequest $request): JsonResponse
    {
        try {
            $transaksi = $this->penjualanService->resolveAccessibleTransaction(
                (string) $request->validated()['session_token'],
                true,
            );
            $data = $this->penjualanService->cartSummary($transaksi);
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Keranjang pelanggan berhasil ditampilkan.',
            'data' => $data,
        ]);
    }

    public function updateCart(UpdateCartPenjualanCoffeeshopRequest $request, KeranjangCoffeeshop $keranjangCoffeeshop): JsonResponse
    {
        $validated = $request->validated();

        try {
            $transaksi = $this->penjualanService->resolveAccessibleTransaction($validated['session_token'], true);
            $cartSummary = $this->penjualanService->updateCartItem(
                $transaksi,
                $keranjangCoffeeshop,
                (int) $validated['JML_ITEM_KERANJANG'],
            );
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Keranjang berhasil diperbarui.',
            'data' => $cartSummary,
        ]);
    }

    public function removeCartItem(SessionTokenPenjualanCoffeeshopRequest $request, KeranjangCoffeeshop $keranjangCoffeeshop): JsonResponse
    {
        try {
            $transaksi = $this->penjualanService->resolveAccessibleTransaction(
                (string) $request->validated()['session_token'],
                true,
            );
            $cartSummary = $this->penjualanService->removeCartItem($transaksi, $keranjangCoffeeshop);
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Item keranjang berhasil dihapus.',
            'data' => $cartSummary,
        ]);
    }

    public function checkout(CheckoutPenjualanCoffeeshopRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();
            $transaksi = $this->penjualanService->resolveAccessibleTransaction($validated['session_token'], true);
            $result = $this->penjualanService->checkout($transaksi, $validated);
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Checkout berhasil dibuat. Menunggu proses pembayaran dan pesanan.',
            'data' => $result,
        ]);
    }

    public function status(SessionTokenPenjualanCoffeeshopRequest $request): JsonResponse
    {
        try {
            $result = $this->penjualanService->customerOrderStatus(
                (string) $request->validated()['session_token'],
            );
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Status pesanan pelanggan berhasil ditampilkan.',
            'data' => $result,
        ]);
    }

    public function confirmPayment(ConfirmPaymentPenjualanCoffeeshopRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();
            $result = $this->penjualanService->confirmCustomerPayment(
                (string) $validated['session_token'],
                $validated,
            );
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Konfirmasi pembayaran pelanggan berhasil dikirim.',
            'data' => $result,
        ]);
    }

    public function confirmDone(SessionTokenPenjualanCoffeeshopRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();
            $result = $this->penjualanService->confirmCustomerDone(
                (string) $validated['session_token'],
            );
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Pesanan berhasil dikonfirmasi selesai.',
            'data' => $result,
        ]);
    }

    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        //
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        //
    }

    /**
     * Display the specified resource.
     */
    public function show(TrPenjualanCoffeeshop $trPenjualanCoffeeshop)
    {
        //
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(TrPenjualanCoffeeshop $trPenjualanCoffeeshop)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, TrPenjualanCoffeeshop $trPenjualanCoffeeshop)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(TrPenjualanCoffeeshop $trPenjualanCoffeeshop)
    {
        //
    }

    private function handleException(\Exception $exception): JsonResponse
    {
        $code = (int) $exception->getCode();
        if ($code < 100 || $code >= 600) {
            $code = 500;
        }

        $message = $exception->getMessage();
        $errors = null;

        $decoded = json_decode($message, true);
        if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
            $message = $decoded['message'] ?? $message;
            $errors = $decoded['errors'] ?? null;
        }

        return response()->json([
            'status' => false,
            'message' => $message,
            'errors' => $errors,
        ], $code);
    }
}
