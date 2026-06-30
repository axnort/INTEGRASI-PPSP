<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Requests\Coffeeshop\LaporanCoffeeshopFilterRequest;
use App\Services\Coffeeshop\LaporanCoffeeshopService;
use Illuminate\Http\JsonResponse;
use InvalidArgumentException;

class LaporanCoffeeshopController extends Controller
{
    public function __construct(
        private readonly LaporanCoffeeshopService $laporanService,
    ) {
    }

    public function arusKas(LaporanCoffeeshopFilterRequest $request): JsonResponse
    {
        return $this->respond(
            'Laporan arus kas berhasil diambil.',
            fn (array $filters): array => $this->laporanService->cashFlow($filters),
            $request,
        );
    }

    public function labaRugi(LaporanCoffeeshopFilterRequest $request): JsonResponse
    {
        return $this->respond(
            'Laporan laba rugi berhasil diambil.',
            fn (array $filters): array => $this->laporanService->profitLoss($filters),
            $request,
        );
    }

    public function menuPalingLaris(LaporanCoffeeshopFilterRequest $request): JsonResponse
    {
        return $this->respond(
            'Laporan menu paling laris berhasil diambil.',
            fn (array $filters): array => $this->laporanService->bestSellingMenus($filters),
            $request,
        );
    }

    public function menuKurangLaku(LaporanCoffeeshopFilterRequest $request): JsonResponse
    {
        return $this->respond(
            'Laporan menu kurang laku berhasil diambil.',
            fn (array $filters): array => $this->laporanService->leastSellingMenus($filters),
            $request,
        );
    }

    public function presensiSiswa(LaporanCoffeeshopFilterRequest $request): JsonResponse
    {
        return $this->respond(
            'Laporan presensi siswa berhasil diambil.',
            fn (array $filters): array => $this->laporanService->studentAttendance($filters),
            $request,
        );
    }

    public function kinerjaSiswa(LaporanCoffeeshopFilterRequest $request): JsonResponse
    {
        return $this->respond(
            'Laporan kinerja siswa berhasil diambil.',
            fn (array $filters): array => $this->laporanService->studentPerformance($filters),
            $request,
        );
    }

    /**
     * @param callable(array): array $callback
     */
    private function respond(string $message, callable $callback, LaporanCoffeeshopFilterRequest $request): JsonResponse
    {
        try {
            $filters = $request->validated();

            return response()->json([
                'message' => $message,
                'data' => $callback($filters),
            ]);
        } catch (InvalidArgumentException $exception) {
            return response()->json([
                'message' => 'Validasi gagal.',
                'errors' => [
                    'period' => [$exception->getMessage()],
                ],
            ], 422);
        }
    }

}
