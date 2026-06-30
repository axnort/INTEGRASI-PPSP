<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Resources\Coffeeshop\RoleCoffeeshopCollection;
use App\Http\Resources\Coffeeshop\RoleCoffeeshopResource;
use App\Http\Requests\Coffeeshop\ListRoleCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\StoreRoleCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\UpdateRoleCoffeeshopRequest;
use App\Models\RoleCoffeeshop;
use Illuminate\Http\JsonResponse;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Schema;

class RoleCoffeeshopController extends Controller
{
    public function index(ListRoleCoffeeshopRequest $request): JsonResponse
    {
        $filters = [
            'search' => $request->input('search'),
        ];
        $paginate = $request->boolean('paginate', true);
        $perPage = max(1, min((int) $request->input('per_page', 10), 100));

        $query = RoleCoffeeshop::query()->withCount('jadwalCoffeeshop');

        if ($this->supportsSoftDeleteFlag()) {
            $query->notDeleted();
        }

        if (is_string($filters['search']) && trim($filters['search']) !== '') {
            $search = trim($filters['search']);

            $query->where(function ($builder) use ($search) {
                $builder->where('NAMA_ROLE_COFFEESHOP', 'like', "%{$search}%");

                if (ctype_digit($search)) {
                    $builder->orWhere('ID_ROLE_COFFEESHOP', (int) $search);
                }
            });
        }

        $query->orderBy('ID_ROLE_COFFEESHOP');

        $result = $paginate ? $query->paginate($perPage) : $query->get();

        if ($result instanceof LengthAwarePaginator) {
            return (new RoleCoffeeshopCollection(collect($result->items())))
                ->additional([
                    'message' => 'Data role cafe berhasil diambil.',
                    'filters' => $filters,
                    'meta' => $this->paginationMeta($result),
                ])
                ->response();
        }

        return (new RoleCoffeeshopCollection($result))
            ->additional([
                'message' => 'Data role cafe berhasil diambil.',
                'filters' => $filters,
            ])
            ->response();
    }

    public function store(StoreRoleCoffeeshopRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $attributes = [
            'NAMA_ROLE_COFFEESHOP' => $validated['nama_role_coffeeshop'],
        ];

        if ($this->supportsSoftDeleteFlag()) {
            $attributes['IS_DELETE'] = false;
        }

        $role = RoleCoffeeshop::query()->create($attributes);

        return (new RoleCoffeeshopResource($role))
            ->additional([
                'success' => true,
                'message' => 'Role cafe berhasil ditambahkan.',
            ])
            ->response()
            ->setStatusCode(201);
    }

    public function show(RoleCoffeeshop $roleCoffeeshop): JsonResponse
    {
        if ($this->supportsSoftDeleteFlag() && (bool) $roleCoffeeshop->IS_DELETE) {
            return response()->json([
                'success' => false,
                'message' => 'Role cafe tidak ditemukan.',
            ], 404);
        }

        return (new RoleCoffeeshopResource($roleCoffeeshop->loadCount('jadwalCoffeeshop')))
            ->additional([
                'success' => true,
                'message' => 'Detail role cafe berhasil diambil.',
            ])
            ->response();
    }

    public function update(UpdateRoleCoffeeshopRequest $request, RoleCoffeeshop $roleCoffeeshop): JsonResponse
    {
        if ($this->supportsSoftDeleteFlag() && (bool) $roleCoffeeshop->IS_DELETE) {
            return response()->json([
                'success' => false,
                'message' => 'Role cafe tidak ditemukan.',
            ], 404);
        }

        if ($this->isProtectedRole($roleCoffeeshop)) {
            return response()->json([
                'success' => false,
                'message' => 'Role bawaan coffeeshop tidak bisa diperbarui.',
            ], 422);
        }

        $validated = $request->validated();
        $attributes = [];

        if (array_key_exists('nama_role_coffeeshop', $validated)) {
            $attributes['NAMA_ROLE_COFFEESHOP'] = $validated['nama_role_coffeeshop'];
        }

        if ($attributes !== []) {
            $roleCoffeeshop->update($attributes);
        }

        return (new RoleCoffeeshopResource($roleCoffeeshop->fresh()->loadCount('jadwalCoffeeshop')))
            ->additional([
                'success' => true,
                'message' => 'Role cafe berhasil diperbarui.',
            ])
            ->response();
    }

    public function destroy(RoleCoffeeshop $roleCoffeeshop): JsonResponse
    {
        if ($this->supportsSoftDeleteFlag() && (bool) $roleCoffeeshop->IS_DELETE) {
            return response()->json([
                'success' => false,
                'message' => 'Role cafe tidak ditemukan.',
            ], 404);
        }

        if ($this->isProtectedRole($roleCoffeeshop)) {
            return response()->json([
                'success' => false,
                'message' => 'Role bawaan coffeeshop tidak bisa dihapus.',
            ], 422);
        }

        if ($roleCoffeeshop->jadwalCoffeeshop()->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Role cafe tidak bisa dihapus karena masih dipakai pada data jadwal.',
            ], 422);
        }

        if ($this->supportsSoftDeleteFlag()) {
            $roleCoffeeshop->update([
                'IS_DELETE' => true,
            ]);
        } else {
            $roleCoffeeshop->delete();
        }

        return response()->json([
            'success' => true,
            'message' => 'Role cafe berhasil dihapus.',
        ]);
    }

    protected function isProtectedRole(RoleCoffeeshop $role): bool
    {
        return in_array((int) $role->ID_ROLE_COFFEESHOP, [
            1, // Kitchen
            2, // Kasir
            3, // Barista
            4, // Waiter
            5, // Guru Pendamping Dapur
            6, // Guru Pendamping Front
            7, // Guru Koordinator
        ], true);
    }

    protected function paginationMeta(LengthAwarePaginator $paginator): array
    {
        return [
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
        ];
    }

    protected function supportsSoftDeleteFlag(): bool
    {
        return Schema::hasColumn('role_coffeeshop', 'IS_DELETE');
    }
}
