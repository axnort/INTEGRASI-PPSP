<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Resources\Coffeeshop\InventarisBarangCoffeeshopCollection;
use App\Http\Resources\Coffeeshop\InventarisBarangCoffeeshopResource;
use App\Http\Requests\Coffeeshop\ListInventarisBarangCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\StoreInventarisBarangCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\UpdateInventarisBarangCoffeeshopRequest;
use App\Models\InventarisBarangCoffeeshop;

class InventarisBarangCoffeeshopController extends Controller
{
    public function references()
    {
        $inventaris = InventarisBarangCoffeeshop::query()
            ->where('STATUS_BARANG_COFFEESHOP', 'Aktif')
            ->orderBy('NAMA_BARANG_COFFEESHOP')
            ->get();

        return (new InventarisBarangCoffeeshopCollection($inventaris))->response();
    }

    public function index(ListInventarisBarangCoffeeshopRequest $request)
    {
        $query = InventarisBarangCoffeeshop::query();

        if ($request->filled('search')) {
            $search = trim($request->search);

            $query->where(function ($builder) use ($search) {
                $builder->where('NAMA_BARANG_COFFEESHOP', 'like', "%{$search}%")
                    ->orWhere('STATUS_BARANG_COFFEESHOP', 'like', "%{$search}%");
            });
        }

        if ($request->filled('status')) {
            $query->where('STATUS_BARANG_COFFEESHOP', $request->status);
        }

        if ($request->filled('tgl_beli_dari')) {
            $query->whereDate('TGL_BELI_BARANG_COFFEESHOP', '>=', $request->tgl_beli_dari);
        }

        if ($request->filled('tgl_beli_sampai')) {
            $query->whereDate('TGL_BELI_BARANG_COFFEESHOP', '<=', $request->tgl_beli_sampai);
        }

        $sortBy = $request->get('sort_by', 'ID_INVENTARIS_COFFEESHOP');
        $sortDirection = strtolower($request->get('sort_direction', 'desc'));
        $allowedSorts = [
            'ID_INVENTARIS_COFFEESHOP',
            'NAMA_BARANG_COFFEESHOP',
            'TGL_BELI_BARANG_COFFEESHOP',
            'HARGA_BARANG_COFFEESHOP',
            'JML_BARANG_COFFEESHOP',
            'STATUS_BARANG_COFFEESHOP',
        ];

        if (! in_array($sortBy, $allowedSorts, true)) {
            $sortBy = 'ID_INVENTARIS_COFFEESHOP';
        }

        $query->orderBy($sortBy, $sortDirection);

        if ($request->boolean('paginate', true)) {
            $perPage = (int) $request->get('per_page', 10);
            $perPage = max(1, min($perPage, 100));

            $paginator = $query->paginate($perPage);

            return (new InventarisBarangCoffeeshopCollection(collect($paginator->items())))
                ->additional([
                    'meta' => [
                        'current_page' => $paginator->currentPage(),
                        'last_page' => $paginator->lastPage(),
                        'per_page' => $paginator->perPage(),
                        'total' => $paginator->total(),
                    ],
                ])
                ->response();
        }

        return (new InventarisBarangCoffeeshopCollection($query->get()))->response();
    }

    public function store(StoreInventarisBarangCoffeeshopRequest $request)
    {
        $inventaris = InventarisBarangCoffeeshop::create($request->validated());

        return (new InventarisBarangCoffeeshopResource($inventaris))
            ->additional([
                'message' => 'Inventaris berhasil ditambahkan.',
            ])
            ->response()
            ->setStatusCode(201);
    }

    public function show(InventarisBarangCoffeeshop $inventarisBarangCoffeeshop)
    {
        $inventarisBarangCoffeeshop->load([
            'logBarang' => fn ($query) => $query->orderByDesc('TGL_CEK_BARANG_COFFEESHOP'),
        ]);

        return (new InventarisBarangCoffeeshopResource($inventarisBarangCoffeeshop))->response();
    }

    public function update(UpdateInventarisBarangCoffeeshopRequest $request, InventarisBarangCoffeeshop $inventarisBarangCoffeeshop)
    {
        $inventarisBarangCoffeeshop->update($request->validated());

        return (new InventarisBarangCoffeeshopResource($inventarisBarangCoffeeshop->fresh()))
            ->additional([
                'message' => 'Inventaris berhasil diperbarui.',
            ])
            ->response();
    }

    public function destroy(InventarisBarangCoffeeshop $inventarisBarangCoffeeshop)
    {
        if ($inventarisBarangCoffeeshop->logBarang()->exists()) {
            return response()->json([
                'message' => 'Inventaris tidak dapat dihapus karena memiliki log terkait.',
            ], 422);
        }

        $inventarisBarangCoffeeshop->delete();

        return response()->json([
            'message' => 'Inventaris berhasil dihapus ya.',
        ]);
    }
}
