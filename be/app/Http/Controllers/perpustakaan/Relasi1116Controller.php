<?php

namespace App\Http\Controllers\perpustakaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\perpustakaan\IndexRelasi1116Request;
use App\Http\Requests\perpustakaan\StoreRelasi1116Request;
use App\Http\Requests\perpustakaan\UpdateRelasi1116Request;
use App\Http\Resources\perpustakaan\Relasi1116Collection;
use App\Http\Resources\perpustakaan\Relasi1116Resource;
use App\Models\Relasi1116;
use App\Responses\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class Relasi1116Controller extends Controller
{
    public function index(IndexRelasi1116Request $request): JsonResponse
    {
        $data = $request->validated();
        $query = $this->relationQuery()
            ->orderBy('ID_REF_KOLEKSI')
            ->orderBy('ISBN');

        if (! empty($data['id_ref_koleksi'])) {
            $query->where('ID_REF_KOLEKSI', $data['id_ref_koleksi']);
        }

        if (! empty($data['isbn'])) {
            $query->where('ISBN', $data['isbn']);
        }

        if (! empty($data['search'])) {
            $search = trim($data['search']);

            $query->where(function (Builder $builder) use ($search) {
                $builder
                    ->where('ISBN', 'like', "%{$search}%")
                    ->orWhereHas('refKoleksi', function (Builder $categoryQuery) use ($search) {
                        $categoryQuery
                            ->where('NO_KATEGORI_BUKU', 'like', "%{$search}%")
                            ->orWhere('DESKRIPSI_KATEGORI', 'like', "%{$search}%");
                    })
                    ->orWhereHas('mstKoleksiBuku', function (Builder $bookQuery) use ($search) {
                        $bookQuery
                            ->where('JUDUL_KOLEKSI', 'like', "%{$search}%")
                            ->orWhere('PENGARANG', 'like', "%{$search}%")
                            ->orWhere('PENERBIT', 'like', "%{$search}%");
                    });
            });
        }

        $items = $query->get();

        if ($items->isEmpty()) {
            return ApiResponse::success([], 'Data relasi koleksi tidak ditemukan');
        }

        return ApiResponse::success(
            new Relasi1116Collection($items),
            'Data relasi koleksi berhasil diambil'
        );
    }

    public function show(int $id_ref_koleksi, string $isbn): JsonResponse
    {
        $relation = $this->findRelation($id_ref_koleksi, $isbn);

        if (! $relation) {
            return ApiResponse::notFound('Data relasi koleksi tidak ditemukan');
        }

        return ApiResponse::success(
            new Relasi1116Resource($relation),
            'Detail relasi koleksi berhasil diambil'
        );
    }

    public function store(StoreRelasi1116Request $request): JsonResponse
    {
        $data = $request->validated();

        DB::transaction(function () use ($data) {
            Relasi1116::query()->create([
                'ID_REF_KOLEKSI' => $data['ID_REF_KOLEKSI'],
                'ISBN' => $data['ISBN'],
            ]);
        });

        return ApiResponse::success(
            new Relasi1116Resource(
                $this->findRelation($data['ID_REF_KOLEKSI'], $data['ISBN'])
            ),
            'Relasi kategori dan buku berhasil disimpan',
            201
        );
    }

    public function update(
        UpdateRelasi1116Request $request,
        int $id_ref_koleksi,
        string $isbn
    ): JsonResponse {
        $relation = $this->findRelation($id_ref_koleksi, $isbn);

        if (! $relation) {
            return ApiResponse::notFound('Data relasi koleksi tidak ditemukan');
        }

        $data = $request->validated();

        DB::transaction(function () use ($id_ref_koleksi, $isbn, $data) {
            DB::table('relation_1116')
                ->where('ID_REF_KOLEKSI', $id_ref_koleksi)
                ->where('ISBN', $isbn)
                ->update([
                    'ID_REF_KOLEKSI' => $data['ID_REF_KOLEKSI'],
                    'ISBN' => $data['ISBN'],
                ]);
        });

        return ApiResponse::success(
            new Relasi1116Resource(
                $this->findRelation($data['ID_REF_KOLEKSI'], $data['ISBN'])
            ),
            'Relasi kategori dan buku berhasil diperbarui'
        );
    }

    public function destroy(int $id_ref_koleksi, string $isbn): JsonResponse
    {
        $relation = $this->findRelation($id_ref_koleksi, $isbn);

        if (! $relation) {
            return ApiResponse::notFound('Data relasi koleksi tidak ditemukan');
        }

        DB::table('relation_1116')
            ->where('ID_REF_KOLEKSI', $id_ref_koleksi)
            ->where('ISBN', $isbn)
            ->delete();

        return ApiResponse::success(
            null,
            'Relasi kategori dan buku berhasil dihapus'
        );
    }

    private function relationQuery(): Builder
    {
        return Relasi1116::query()->with([
            'refKoleksi',
            'mstKoleksiBuku',
        ]);
    }

    private function findRelation(
        int $categoryId,
        string $isbn
    ): ?Relasi1116 {
        return $this->relationQuery()
            ->where('ID_REF_KOLEKSI', $categoryId)
            ->where('ISBN', $isbn)
            ->first();
    }
}
