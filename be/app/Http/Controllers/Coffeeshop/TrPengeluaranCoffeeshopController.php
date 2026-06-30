<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Requests\Coffeeshop\ListTrPengeluaranCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\StoreDtPengeluaranCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\StoreTrPengeluaranCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\UpdateDtPengeluaranCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\UpdateTrPengeluaranCoffeeshopRequest;
use App\Models\DtPengeluaranCoffeeshop;
use App\Models\TrPengeluaranCoffeeshop;
use App\Services\Coffeeshop\PengeluaranService;

class TrPengeluaranCoffeeshopController extends Controller
{
    public function __construct(
        private readonly PengeluaranService $pengeluaranService,
    ) {
    }

    public function index(ListTrPengeluaranCoffeeshopRequest $request)
    {
        $filters = $request->only([
            'search',
            'tanggal',
            'tanggal_dari',
            'tanggal_sampai',
            'periode',
            'periode_dari',
            'periode_sampai',
            'sort_by',
            'sort_direction',
        ]);
        $paginate = $request->boolean('paginate', true);
        $perPage = max(1, min((int) $request->query('per_page', 10), 100));

        return response()->json($this->pengeluaranService->list($filters, $paginate, $perPage));
    }

    public function store(StoreTrPengeluaranCoffeeshopRequest $request)
    {
        $pengeluaran = $this->pengeluaranService->store($request->validated());

        return response()->json([
            'message' => 'Pengeluaran non bahan baku berhasil ditambahkan.',
            'data' => $pengeluaran,
        ], 201);
    }

    public function show(TrPengeluaranCoffeeshop $trPengeluaranCoffeeshop)
    {
        return response()->json($this->pengeluaranService->show($trPengeluaranCoffeeshop));
    }

    public function update(UpdateTrPengeluaranCoffeeshopRequest $request, TrPengeluaranCoffeeshop $trPengeluaranCoffeeshop)
    {
        $pengeluaran = $this->pengeluaranService->update($trPengeluaranCoffeeshop, $request->validated());

        return response()->json([
            'message' => 'Pengeluaran non bahan baku berhasil diperbarui.',
            'data' => $pengeluaran,
        ]);
    }

    public function destroy(TrPengeluaranCoffeeshop $trPengeluaranCoffeeshop)
    {
        $this->pengeluaranService->destroy($trPengeluaranCoffeeshop);

        return response()->json([
            'message' => 'Pengeluaran non bahan baku berhasil dihapus.',
        ]);
    }

    public function storeDetail(StoreDtPengeluaranCoffeeshopRequest $request, TrPengeluaranCoffeeshop $trPengeluaranCoffeeshop)
    {
        $result = $this->pengeluaranService->storeDetail($trPengeluaranCoffeeshop, $request->validated());

        return response()->json([
            'message' => 'Detail pengeluaran berhasil ditambahkan.',
            'data' => $result['detail'],
            'transaksi' => $result['transaksi'],
        ], 201);
    }

    public function updateDetail(
        UpdateDtPengeluaranCoffeeshopRequest $request,
        TrPengeluaranCoffeeshop $trPengeluaranCoffeeshop,
        DtPengeluaranCoffeeshop $dtPengeluaranCoffeeshop
    ) {
        if (! $this->pengeluaranService->detailMilikTransaksi($trPengeluaranCoffeeshop, $dtPengeluaranCoffeeshop)) {
            return response()->json([
                'message' => 'Detail pengeluaran tidak ditemukan pada transaksi ini.',
            ], 404);
        }

        $result = $this->pengeluaranService->updateDetail(
            $trPengeluaranCoffeeshop,
            $dtPengeluaranCoffeeshop,
            $request->validated(),
        );

        return response()->json([
            'message' => 'Detail pengeluaran berhasil diperbarui.',
            'data' => $result['detail'],
            'transaksi' => $result['transaksi'],
        ]);
    }

    public function destroyDetail(
        TrPengeluaranCoffeeshop $trPengeluaranCoffeeshop,
        DtPengeluaranCoffeeshop $dtPengeluaranCoffeeshop
    ) {
        if (! $this->pengeluaranService->detailMilikTransaksi($trPengeluaranCoffeeshop, $dtPengeluaranCoffeeshop)) {
            return response()->json([
                'message' => 'Detail pengeluaran tidak ditemukan pada transaksi ini.',
            ], 404);
        }

        $transaksi = $this->pengeluaranService->destroyDetail($trPengeluaranCoffeeshop, $dtPengeluaranCoffeeshop);

        return response()->json([
            'message' => 'Detail pengeluaran berhasil dihapus.',
            'transaksi' => $transaksi,
        ]);
    }
}
