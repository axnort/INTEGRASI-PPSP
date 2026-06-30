<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Requests\Coffeeshop\CashierOrderTrPenjualanPetugasRequest;
use App\Http\Requests\Coffeeshop\ListTrPenjualanPetugasRequest;
use App\Http\Requests\Coffeeshop\MenuOptionsTrPenjualanPetugasRequest;
use App\Http\Requests\Coffeeshop\UpdateStatusTrPenjualanPetugasRequest;
use App\Http\Requests\Coffeeshop\VerifyPaymentTrPenjualanPetugasRequest;
use App\Models\TrPenjualanCoffeeshop;
use App\Services\Coffeeshop\PenjualanService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TrPenjualanPetugasController extends Controller
{
    private const CASHIER_PAYMENT_METHODS = ['Tunai', 'QRIS', 'Transfer', 'Kartu Debit', 'Debit', 'E-Wallet'];

    public function __construct(
        private readonly PenjualanService $penjualanService,
    ) {
    }

    public function index(ListTrPenjualanPetugasRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $role = $request->attributes->get('auth.access')['role'] ?? null;

        $data = in_array($role, ['kitchen', 'barista', 'waiter'], true)
            ? $this->penjualanService->listStationOrders(
                (string) $role,
                $validated['search'] ?? null,
                $validated['status'] ?? null,
                $validated['jenis_penjualan'] ?? null,
            )
            : $this->penjualanService->listCashierOrders(
                $validated['search'] ?? null,
                $validated['status'] ?? null,
                $validated['jenis_penjualan'] ?? null,
            );

        return response()->json([
            'success' => true,
            'message' => 'Daftar pesanan berhasil diambil.',
            'data' => $data,
        ]);
    }

    public function menuOptions(MenuOptionsTrPenjualanPetugasRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $data = $this->penjualanService->getCashierMenuOptions(
            $validated['search'] ?? null,
            $request->boolean('available_only', false),
        );

        return response()->json([
            'success' => true,
            'message' => 'Daftar menu kasir berhasil diambil.',
            'data' => $data,
        ]);
    }

    public function store(CashierOrderTrPenjualanPetugasRequest $request): JsonResponse
    {
        try {
            $order = $this->penjualanService->createCashierOrder($request->validated());
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Pesanan kasir berhasil ditambahkan.',
            'data' => [
                'order' => $order,
            ],
        ], 201);
    }

    public function show(TrPenjualanCoffeeshop $trPenjualanCoffeeshop): JsonResponse
    {
        try {
            $order = $this->penjualanService->showCashierOrder($trPenjualanCoffeeshop);
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Detail pesanan kasir berhasil diambil.',
            'data' => [
                'order' => $order,
            ],
        ]);
    }

    public function paymentProof(
        TrPenjualanCoffeeshop $trPenjualanCoffeeshop,
        string $proofType,
    ): JsonResponse|StreamedResponse|BinaryFileResponse {
        try {
            return $this->penjualanService->streamPaymentProof($trPenjualanCoffeeshop, $proofType);
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }
    }

    public function update(CashierOrderTrPenjualanPetugasRequest $request, TrPenjualanCoffeeshop $trPenjualanCoffeeshop): JsonResponse
    {
        try {
            $order = $this->penjualanService->updateCashierOrder(
                $trPenjualanCoffeeshop,
                $request->validated(),
            );
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Pesanan kasir berhasil diperbarui.',
            'data' => [
                'order' => $order,
            ],
        ]);
    }

    public function verifyOrder(TrPenjualanCoffeeshop $trPenjualanCoffeeshop): JsonResponse
    {
        try {
            $order = $this->penjualanService->verifyCashierOrder($trPenjualanCoffeeshop);
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Pre order berhasil diverifikasi.',
            'data' => [
                'order' => $order,
            ],
        ]);
    }

    public function rejectOrder(TrPenjualanCoffeeshop $trPenjualanCoffeeshop): JsonResponse
    {
        try {
            $order = $this->penjualanService->rejectCashierOrder($trPenjualanCoffeeshop);
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Pre order berhasil ditolak.',
            'data' => [
                'order' => $order,
            ],
        ]);
    }

    public function verifyPayment(VerifyPaymentTrPenjualanPetugasRequest $request, TrPenjualanCoffeeshop $trPenjualanCoffeeshop): JsonResponse
    {
        try {
            $order = $this->penjualanService->verifyCashierPayment(
                $trPenjualanCoffeeshop,
                $request->validated(),
            );
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Pembayaran pesanan berhasil diverifikasi.',
            'data' => [
                'order' => $order,
            ],
        ]);
    }

    public function rejectPayment(TrPenjualanCoffeeshop $trPenjualanCoffeeshop): JsonResponse
    {
        try {
            $order = $this->penjualanService->rejectCashierPayment($trPenjualanCoffeeshop);
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Konfirmasi pembayaran pre order berhasil ditolak.',
            'data' => [
                'order' => $order,
            ],
        ]);
    }

    public function markReady(TrPenjualanCoffeeshop $trPenjualanCoffeeshop): JsonResponse
    {
        try {
            $order = $this->penjualanService->markPreOrderReady($trPenjualanCoffeeshop);
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Pre order berhasil ditandai siap diantar atau diambil.',
            'data' => [
                'order' => $order,
            ],
        ]);
    }

    public function completeProcessing(TrPenjualanCoffeeshop $trPenjualanCoffeeshop): JsonResponse
    {
        try {
            $order = $this->penjualanService->completePreOrderProcessing($trPenjualanCoffeeshop);
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Pre order berhasil ditandai selesai diproses.',
            'data' => [
                'order' => $order,
            ],
        ]);
    }

    public function markDone(TrPenjualanCoffeeshop $trPenjualanCoffeeshop): JsonResponse
    {
        try {
            $order = $this->penjualanService->markPreOrderDone($trPenjualanCoffeeshop);
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Pre order berhasil ditandai sudah diserahkan.',
            'data' => [
                'order' => $order,
            ],
        ]);
    }

    public function updateStatus(UpdateStatusTrPenjualanPetugasRequest $request, TrPenjualanCoffeeshop $trPenjualanCoffeeshop): JsonResponse
    {
        $role = $request->attributes->get('auth.access')['role'] ?? null;
        $validated = $request->validated();
        $station = in_array($role, ['kitchen', 'barista', 'waiter'], true)
            ? (string) $role
            : ($role === 'guru_koordinator'
                ? (string) ($validated['STATION'] ?? '')
                : '');

        if (! in_array($station, ['kitchen', 'barista', 'waiter'], true)) {
            return response()->json([
                'success' => false,
                'message' => 'Akses ditolak.',
            ], 403);
        }

        try {
            $order = array_key_exists('STATUS_DETAIL', $validated)
                ? $this->penjualanService->updateStationOrderDetailStatus(
                    $trPenjualanCoffeeshop,
                    $station,
                    (string) $validated['STATUS_DETAIL'],
                )
                : $this->penjualanService->updateStationOrderStatus(
                    $trPenjualanCoffeeshop,
                    $station,
                    (string) $validated['STATUS_TR_PENJUALAN'],
                );
        } catch (\Exception $exception) {
            return $this->handleException($exception);
        }

        return response()->json([
            'success' => true,
            'message' => 'Status pesanan berhasil diperbarui.',
            'data' => [
                'order' => $order,
            ],
        ]);
    }

    private function handleException(\Exception $exception): JsonResponse
    {
        $code = $exception->getCode();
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
