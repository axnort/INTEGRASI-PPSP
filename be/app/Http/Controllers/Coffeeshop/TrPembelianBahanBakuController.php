<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Resources\Coffeeshop\DtPembelianBahanBakuResource;
use App\Http\Resources\Coffeeshop\TrPembelianBahanBakuCollection;
use App\Http\Resources\Coffeeshop\TrPembelianBahanBakuResource;
use App\Http\Requests\Coffeeshop\AdjustStockBahanBakuRequest;
use App\Http\Requests\Coffeeshop\ListTrPembelianBahanBakuRequest;
use App\Http\Requests\Coffeeshop\StoreDtPembelianBahanBakuRequest;
use App\Http\Requests\Coffeeshop\StoreTrPembelianBahanBakuRequest;
use App\Http\Requests\Coffeeshop\UpdateDtPembelianBahanBakuRequest;
use App\Http\Requests\Coffeeshop\UpdateTrPembelianBahanBakuRequest;
use App\Models\DtPembelianBahanBaku;
use App\Models\TrPembelianBahanBaku;
use App\Services\Coffeeshop\PembelianBahanBakuService;
use Illuminate\Http\JsonResponse;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Validation\ValidationException;

class TrPembelianBahanBakuController extends Controller
{
    public function __construct(
        private readonly PembelianBahanBakuService $pembelianBahanBakuService,
    ) {
    }

    public function index(ListTrPembelianBahanBakuRequest $request): JsonResponse
    {
        $filters = $request->only([
            'search',
            'tanggal',
            'tanggal_dari',
            'tanggal_sampai',
            'periode',
            'periode_dari',
            'periode_sampai',
            'ID_BAHAN_BAKU',
            'id_bahan_baku',
            'bahan_baku_id',
            'ID_JADWAL_COFFEESHOP',
            'id_jadwal_coffeeshop',
            'jadwal_id',
            'sort_by',
            'sort_direction',
        ]);
        $paginate = $request->boolean('paginate', true);
        $perPage = max(1, min((int) $request->query('per_page', 10), 100));
        $result = $this->pembelianBahanBakuService->list($filters, $paginate, $perPage);

        if ($result instanceof LengthAwarePaginator) {
            return (new TrPembelianBahanBakuCollection(collect($result->items())))
                ->additional([
                    'message' => 'Daftar pembelian bahan baku berhasil diambil.',
                    'filters' => $filters,
                    'meta' => [
                        'current_page' => $result->currentPage(),
                        'last_page' => $result->lastPage(),
                        'per_page' => $result->perPage(),
                        'total' => $result->total(),
                    ],
                ])
                ->response();
        }

        return (new TrPembelianBahanBakuCollection($result->values()))
            ->additional([
                'message' => 'Daftar pembelian bahan baku berhasil diambil.',
                'filters' => $filters,
            ])
            ->response();
    }

    public function store(StoreTrPembelianBahanBakuRequest $request): JsonResponse
    {
        try {
            $pembelian = $this->pembelianBahanBakuService->store($request->validated());
        } catch (ValidationException $exception) {
            return $this->validationErrorResponse($exception->errors());
        }

        return (new TrPembelianBahanBakuResource($pembelian))
            ->additional([
                'message' => 'Pembelian bahan baku berhasil ditambahkan.',
            ])
            ->response()
            ->setStatusCode(201);
    }

    public function show(TrPembelianBahanBaku $trPembelianBahanBaku): JsonResponse
    {
        return (new TrPembelianBahanBakuResource(
            $this->pembelianBahanBakuService->show($trPembelianBahanBaku)
        ))
            ->additional([
                'message' => 'Detail pembelian bahan baku berhasil diambil.',
            ])
            ->response();
    }

    public function update(UpdateTrPembelianBahanBakuRequest $request, TrPembelianBahanBaku $trPembelianBahanBaku): JsonResponse
    {
        try {
            $pembelian = $this->pembelianBahanBakuService->update($trPembelianBahanBaku, $request->validated());
        } catch (ValidationException $exception) {
            return $this->validationErrorResponse($exception->errors());
        }

        return (new TrPembelianBahanBakuResource($pembelian))
            ->additional([
                'message' => 'Pembelian bahan baku berhasil diperbarui.',
            ])
            ->response();
    }

    public function destroy(TrPembelianBahanBaku $trPembelianBahanBaku): JsonResponse
    {
        try {
            $this->pembelianBahanBakuService->destroy($trPembelianBahanBaku);
        } catch (ValidationException $exception) {
            return $this->validationErrorResponse($exception->errors());
        }

        return response()->json([
            'message' => 'Pembelian bahan baku berhasil dihapus.',
        ]);
    }

    public function storeDetail(StoreDtPembelianBahanBakuRequest $request, TrPembelianBahanBaku $trPembelianBahanBaku): JsonResponse
    {
        try {
            $result = $this->pembelianBahanBakuService->storeDetail($trPembelianBahanBaku, $request->validated());
        } catch (ValidationException $exception) {
            return $this->validationErrorResponse($exception->errors());
        }

        return response()->json([
            'message' => 'Detail pembelian bahan baku berhasil ditambahkan.',
            'data' => (new DtPembelianBahanBakuResource($result['detail']))->resolve(),
            'transaksi' => (new TrPembelianBahanBakuResource($result['transaksi']))->resolve(),
        ], 201);
    }

    public function updateDetail(UpdateDtPembelianBahanBakuRequest $request, TrPembelianBahanBaku $trPembelianBahanBaku, DtPembelianBahanBaku $dtPembelianBahanBaku): JsonResponse {
        if (! $this->pembelianBahanBakuService->detailMilikTransaksi($trPembelianBahanBaku, $dtPembelianBahanBaku)) {
            return response()->json([
                'message' => 'Detail pembelian bahan baku tidak ditemukan pada transaksi ini.',
            ], 404);
        }

        try {
            $result = $this->pembelianBahanBakuService->updateDetail(
                $trPembelianBahanBaku,
                $dtPembelianBahanBaku,
                $request->validated(),
            );
        } catch (ValidationException $exception) {
            return $this->validationErrorResponse($exception->errors());
        }

        return response()->json([
            'message' => 'Detail pembelian bahan baku berhasil diperbarui.',
            'data' => (new DtPembelianBahanBakuResource($result['detail']))->resolve(),
            'transaksi' => (new TrPembelianBahanBakuResource($result['transaksi']))->resolve(),
        ]);
    }

    public function destroyDetail(TrPembelianBahanBaku $trPembelianBahanBaku, DtPembelianBahanBaku $dtPembelianBahanBaku): JsonResponse {
        if (! $this->pembelianBahanBakuService->detailMilikTransaksi($trPembelianBahanBaku, $dtPembelianBahanBaku)) {
            return response()->json([
                'message' => 'Detail pembelian bahan baku tidak ditemukan pada transaksi ini.',
            ], 404);
        }

        try {
            $transaksi = $this->pembelianBahanBakuService->destroyDetail($trPembelianBahanBaku, $dtPembelianBahanBaku);
        } catch (ValidationException $exception) {
            return $this->validationErrorResponse($exception->errors());
        }

        return response()->json([
            'message' => 'Detail pembelian bahan baku berhasil dihapus.',
            'transaksi' => (new TrPembelianBahanBakuResource($transaksi))->resolve(),
        ]);
    }

    public function adjustStock(AdjustStockBahanBakuRequest $request): JsonResponse
    {
        try {
            $result = $this->pembelianBahanBakuService->adjustStock($request->validated());
        } catch (ValidationException $exception) {
            return $this->validationErrorResponse($exception->errors());
        }

        return response()->json([
            'message' => 'Penyesuaian stok akhir bahan baku berhasil disimpan.',
            'data' => $result,
        ]);
    }

    protected function validationErrorResponse(array $errors): JsonResponse
    {
        return response()->json([
            'message' => 'Validasi gagal.',
            'errors' => $errors,
        ], 422);
    }
}
