<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Resources\Coffeeshop\LogBarangCoffeeshopCollection;
use App\Http\Resources\Coffeeshop\LogBarangCoffeeshopResource;
use App\Http\Requests\Coffeeshop\ListLogBarangCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\StoreLogBarangCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\UpdateLogBarangCoffeeshopRequest;
use App\Models\LogBarangCoffeeshop;
use Illuminate\Support\Facades\DB;

class LogBarangCoffeeshopController extends Controller
{
    public function index(ListLogBarangCoffeeshopRequest $request)
    {
        $query = LogBarangCoffeeshop::query()
            ->with('inventarisBarang')
            ->whereHas('inventarisBarang', function ($builder) {
                $builder->where('STATUS_BARANG_COFFEESHOP', '!=', 'Nonaktif');
            })
            ->when($request->filled('search'), function ($builder) use ($request) {
                $search = trim($request->search);

                $builder->where(function ($nested) use ($search) {
                    $nested->where('KONDISI_BARANG_COFFEESHOP', 'like', "%{$search}%")
                        ->orWhere('KET_BARANG_COFFEESHOP', 'like', "%{$search}%")
                        ->orWhereHas('inventarisBarang', function ($inventarisQuery) use ($search) {
                            $inventarisQuery->where('NAMA_BARANG_COFFEESHOP', 'like', "%{$search}%");
                        });
                });
            })
            ->when($request->filled('inventaris_id'), function ($builder) use ($request) {
                $builder->where('ID_INVENTARIS_COFFEESHOP', $request->inventaris_id);
            })
            ->when($request->filled('tanggal'), function ($builder) use ($request) {
                $builder->whereDate('TGL_CEK_BARANG_COFFEESHOP', $request->tanggal);
            })
            ->when($request->filled('tanggal_dari'), function ($builder) use ($request) {
                $builder->whereDate('TGL_CEK_BARANG_COFFEESHOP', '>=', $request->tanggal_dari);
            })
            ->when($request->filled('tanggal_sampai'), function ($builder) use ($request) {
                $builder->whereDate('TGL_CEK_BARANG_COFFEESHOP', '<=', $request->tanggal_sampai);
            })
            ->when($request->filled('status'), function ($builder) use ($request) {
                $builder->where('KONDISI_BARANG_COFFEESHOP', $request->status);
            })
            ->orderByDesc('TGL_CEK_BARANG_COFFEESHOP')
            ->orderByDesc('ID_LOG_BARANG_COFFEESHOP');

        if ($request->boolean('paginate', true)) {
            $perPage = (int) $request->get('per_page', 10);
            $perPage = max(1, min($perPage, 100));

            $paginator = $query->paginate($perPage);

            return (new LogBarangCoffeeshopCollection(collect($paginator->items())))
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

        return (new LogBarangCoffeeshopCollection($query->get()))->response();
    }

    public function create()
    {
        return response()->json([
            'message' => 'Gunakan endpoint store untuk mencatat log inventaris.',
        ], 405);
    }

    public function store(StoreLogBarangCoffeeshopRequest $request)
    {
        if (is_array($request->input('items'))) {
            $validated = $request->validated();

            $logs = DB::transaction(function () use ($validated) {
                return collect($validated['items'])
                    ->map(fn (array $item) => LogBarangCoffeeshop::create($item)->load('inventarisBarang'))
                    ->all();
            });

            return (new LogBarangCoffeeshopCollection(collect($logs)))
                ->additional([
                    'message' => 'Semua log inventaris berhasil ditambahkan.',
                ])
                ->response()
                ->setStatusCode(201);
        }

        $log = LogBarangCoffeeshop::create($request->validated())->load('inventarisBarang');

        return (new LogBarangCoffeeshopResource($log))
            ->additional([
                'message' => 'Log inventaris berhasil ditambahkan.',
            ])
            ->response()
            ->setStatusCode(201);
    }

    public function show(LogBarangCoffeeshop $logBarangCoffeeshop)
    {
        return (new LogBarangCoffeeshopResource($logBarangCoffeeshop->load('inventarisBarang')))->response();
    }

    public function edit(LogBarangCoffeeshop $logBarangCoffeeshop)
    {
        return response()->json([
            'message' => 'Gunakan endpoint update untuk mengubah log inventaris.',
        ], 405);
    }

    public function update(UpdateLogBarangCoffeeshopRequest $request, LogBarangCoffeeshop $logBarangCoffeeshop)
    {
        $logBarangCoffeeshop->update($request->validated());
        $log = $logBarangCoffeeshop->fresh()->load('inventarisBarang');

        return (new LogBarangCoffeeshopResource($log))
            ->additional([
                'message' => 'Log inventaris berhasil diperbarui.',
            ])
            ->response();
    }

    public function destroy(LogBarangCoffeeshop $logBarangCoffeeshop)
    {
        $logBarangCoffeeshop->delete();

        return response()->json([
            'message' => 'Log inventaris berhasil dihapus.',
        ]);
    }
}
