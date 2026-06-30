<?php

namespace App\Http\Controllers\perpustakaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\perpustakaan\IndexRefKoleksiRequest;
use App\Http\Requests\perpustakaan\StoreRefKoleksiRequest;
use App\Http\Requests\perpustakaan\UpdateRefKoleksiRequest;
use App\Http\Resources\perpustakaan\RefKoleksiCollection;
use App\Http\Resources\perpustakaan\RefKoleksiResource;
use App\Models\RefKoleksi;
use App\Responses\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class RefKoleksiController extends Controller
{
    public function index(IndexRefKoleksiRequest $request): JsonResponse
    {
        $data = $request->validated();
        $query = RefKoleksi::query()
            ->withCount('mstKoleksiBuku')
            ->orderBy('NO_KATEGORI_BUKU');

        if (! ($data['include_inactive'] ?? false)) {
            $query->where('IS_DELETE', false);
        }

        if (! empty($data['search'])) {
            $search = trim($data['search']);

            $query->where(function (Builder $builder) use ($search) {
                $builder
                    ->where('ID_REF_KOLEKSI', 'like', "%{$search}%")
                    ->orWhere('NO_KATEGORI_BUKU', 'like', "%{$search}%")
                    ->orWhere('DESKRIPSI_KATEGORI', 'like', "%{$search}%");
            });
        }

        $items = $query->get();

        if ($items->isEmpty()) {
            return ApiResponse::success([], 'Data klasifikasi koleksi tidak ditemukan');
        }

        return ApiResponse::success(
            new RefKoleksiCollection($items),
            'Data klasifikasi koleksi berhasil diambil'
        );
    }

    public function show(int $id): JsonResponse
    {
        $category = RefKoleksi::query()
            ->with('mstKoleksiBuku')
            ->withCount('mstKoleksiBuku')
            ->find($id);

        if (! $category) {
            return ApiResponse::notFound('Data klasifikasi koleksi tidak ditemukan');
        }

        return ApiResponse::success(
            new RefKoleksiResource($category),
            'Detail klasifikasi koleksi berhasil diambil'
        );
    }

    public function store(StoreRefKoleksiRequest $request): JsonResponse
    {
        $data = $request->validated();

        $category = DB::transaction(function () use ($data) {
            $category = new RefKoleksi;
            $category->ID_REF_KOLEKSI = $this->nextId();
            $category->NO_KATEGORI_BUKU = $data['NO_KATEGORI_BUKU'];
            $category->DESKRIPSI_KATEGORI = $data['DESKRIPSI_KATEGORI'];
            $category->IS_DELETE = (bool) ($data['IS_DELETE'] ?? false);
            $category->save();

            return $category;
        });

        $category->setAttribute('mst_koleksi_buku_count', 0);

        return ApiResponse::success(
            new RefKoleksiResource($category),
            'Data klasifikasi koleksi berhasil disimpan',
            201
        );
    }

    public function update(UpdateRefKoleksiRequest $request, int $id): JsonResponse
    {
        $category = RefKoleksi::find($id);

        if (! $category) {
            return ApiResponse::notFound('Data klasifikasi koleksi tidak ditemukan');
        }

        $data = $request->validated();

        $category->update([
            'NO_KATEGORI_BUKU' => $data['NO_KATEGORI_BUKU'],
            'DESKRIPSI_KATEGORI' => $data['DESKRIPSI_KATEGORI'],
            'IS_DELETE' => (bool) ($data['IS_DELETE'] ?? $category->IS_DELETE),
        ]);

        $category->loadCount('mstKoleksiBuku');

        return ApiResponse::success(
            new RefKoleksiResource($category),
            'Data klasifikasi koleksi berhasil diperbarui'
        );
    }

    public function destroy(int $id): JsonResponse
    {
        $category = RefKoleksi::find($id);

        if (! $category) {
            return ApiResponse::notFound('Data klasifikasi koleksi tidak ditemukan');
        }

        if ($category->mstKoleksiBuku()->exists()) {
            return ApiResponse::error(
                'Klasifikasi tidak dapat dihapus karena masih digunakan oleh koleksi buku.',
                422
            );
        }

        $category->delete();

        return ApiResponse::success(null, 'Data klasifikasi koleksi berhasil dihapus');
    }

    private function nextId(): int
    {
        $currentId = RefKoleksi::query()
            ->orderByDesc('ID_REF_KOLEKSI')
            ->lockForUpdate()
            ->value('ID_REF_KOLEKSI');

        return ((int) $currentId) + 1;
    }
}
