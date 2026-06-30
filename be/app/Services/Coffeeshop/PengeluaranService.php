<?php

namespace App\Services\Coffeeshop;

use App\Models\DtPengeluaranCoffeeshop;
use App\Models\TrPengeluaranCoffeeshop;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class PengeluaranService
{
    public function list(array $filters = [], bool $paginate = true, int $perPage = 10): LengthAwarePaginator|Collection
    {
        $query = TrPengeluaranCoffeeshop::query()
            ->with([
                'detailPengeluaran' => fn ($detailQuery) => $detailQuery->orderBy('ID_DT_PENGELUARAN'),
            ])
            ->withCount('detailPengeluaran');

        if (! empty($filters['search'])) {
            $search = trim((string) $filters['search']);

            $query->where(function ($builder) use ($search) {
                $builder->where('KET_PENGELUARAN', 'like', "%{$search}%")
                    ->orWhere('TOTAL_PENGELUARAN', 'like', "%{$search}%")
                    ->orWhereHas('detailPengeluaran', function ($detailQuery) use ($search) {
                        $detailQuery->where('DESKRIPSI_PENGELUARAN', 'like', "%{$search}%")
                            ->orWhere('LINK_NOTA_PENGELUARAN', 'like', "%{$search}%");
                    });

                if (is_numeric($search)) {
                    $builder->orWhere('ID_TR_PENGELUARAN', (int) $search);
                }
            });
        }

        if (! empty($filters['tanggal'])) {
            $query->whereDate('TGL_TR_PENGELUARAN', $filters['tanggal']);
        }

        $tanggalDari = $filters['tanggal_dari'] ?? $filters['periode_dari'] ?? null;
        if ($tanggalDari !== null && $tanggalDari !== '') {
            $query->whereDate('TGL_TR_PENGELUARAN', '>=', $tanggalDari);
        }

        $tanggalSampai = $filters['tanggal_sampai'] ?? $filters['periode_sampai'] ?? null;
        if ($tanggalSampai !== null && $tanggalSampai !== '') {
            $query->whereDate('TGL_TR_PENGELUARAN', '<=', $tanggalSampai);
        }

        if (! empty($filters['periode']) && preg_match('/^\d{4}-\d{2}$/', (string) $filters['periode']) === 1) {
            [$tahun, $bulan] = explode('-', (string) $filters['periode']);

            $query->whereYear('TGL_TR_PENGELUARAN', (int) $tahun)
                ->whereMonth('TGL_TR_PENGELUARAN', (int) $bulan);
        }

        $sortBy = $filters['sort_by'] ?? 'TGL_TR_PENGELUARAN';
        $sortDirection = strtolower((string) ($filters['sort_direction'] ?? 'desc')) === 'asc' ? 'asc' : 'desc';
        $allowedSorts = [
            'ID_TR_PENGELUARAN',
            'TGL_TR_PENGELUARAN',
            'TOTAL_PENGELUARAN',
        ];

        if (! in_array($sortBy, $allowedSorts, true)) {
            $sortBy = 'TGL_TR_PENGELUARAN';
        }

        $query->orderBy($sortBy, $sortDirection)
            ->orderByDesc('ID_TR_PENGELUARAN');

        if ($paginate) {
            return $query->paginate($perPage);
        }

        return $query->get();
    }

    public function store(array $payload): TrPengeluaranCoffeeshop
    {
        $detailPayloads = collect($payload['DETAIL_PENGELUARAN'] ?? []);

        return DB::transaction(function () use ($payload, $detailPayloads) {
            $transaksi = TrPengeluaranCoffeeshop::create([
                'TGL_TR_PENGELUARAN' => $payload['TGL_TR_PENGELUARAN'],
                'KET_PENGELUARAN' => $payload['KET_PENGELUARAN'] ?? null,
                'TOTAL_PENGELUARAN' => $detailPayloads->isNotEmpty()
                    ? $detailPayloads->sum('SUBTOTAL_PENGELUARAN')
                    : ($payload['TOTAL_PENGELUARAN'] ?? 0),
            ]);

            $detailPayloads->each(function (array $detail) use ($transaksi): void {
                $transaksi->detailPengeluaran()->create([
                    'LINK_NOTA_PENGELUARAN' => $detail['LINK_NOTA_PENGELUARAN'] ?? null,
                    'SUBTOTAL_PENGELUARAN' => $detail['SUBTOTAL_PENGELUARAN'],
                    'DESKRIPSI_PENGELUARAN' => $detail['DESKRIPSI_PENGELUARAN'],
                ]);
            });

            return $this->loadPengeluaran($transaksi->fresh());
        });
    }

    public function show(TrPengeluaranCoffeeshop $trPengeluaranCoffeeshop): TrPengeluaranCoffeeshop
    {
        return $this->loadPengeluaran($trPengeluaranCoffeeshop);
    }

    public function update(TrPengeluaranCoffeeshop $trPengeluaranCoffeeshop, array $payload): TrPengeluaranCoffeeshop
    {
        $headerAttributes = collect($payload)
            ->except('DETAIL_PENGELUARAN')
            ->all();
        $detailPayloads = collect($payload['DETAIL_PENGELUARAN'] ?? []);

        return DB::transaction(function () use ($trPengeluaranCoffeeshop, $payload, $headerAttributes, $detailPayloads) {
            $trPengeluaranCoffeeshop->update($headerAttributes);

            if (array_key_exists('DETAIL_PENGELUARAN', $payload)) {
                $this->syncDetailPengeluaran($trPengeluaranCoffeeshop, $detailPayloads);
            }

            if ($trPengeluaranCoffeeshop->detailPengeluaran()->exists()) {
                $this->syncTotalPengeluaran($trPengeluaranCoffeeshop);
            } elseif (array_key_exists('TOTAL_PENGELUARAN', $payload) && $payload['TOTAL_PENGELUARAN'] !== null) {
                $trPengeluaranCoffeeshop->update([
                    'TOTAL_PENGELUARAN' => $payload['TOTAL_PENGELUARAN'],
                ]);
            } elseif (array_key_exists('DETAIL_PENGELUARAN', $payload)) {
                $trPengeluaranCoffeeshop->update([
                    'TOTAL_PENGELUARAN' => 0,
                ]);
            }

            return $this->loadPengeluaran($trPengeluaranCoffeeshop->fresh());
        });
    }

    public function destroy(TrPengeluaranCoffeeshop $trPengeluaranCoffeeshop): void
    {
        DB::transaction(function () use ($trPengeluaranCoffeeshop): void {
            $trPengeluaranCoffeeshop->detailPengeluaran()->delete();
            $trPengeluaranCoffeeshop->delete();
        });
    }

    public function storeDetail(TrPengeluaranCoffeeshop $trPengeluaranCoffeeshop, array $payload): array
    {
        return DB::transaction(function () use ($trPengeluaranCoffeeshop, $payload) {
            $detail = $trPengeluaranCoffeeshop->detailPengeluaran()->create($payload);
            $this->syncTotalPengeluaran($trPengeluaranCoffeeshop);

            return [
                'detail' => $detail->fresh()->load('transaksiPengeluaran'),
                'transaksi' => $this->loadPengeluaran($trPengeluaranCoffeeshop->fresh()),
            ];
        });
    }

    public function updateDetail(
        TrPengeluaranCoffeeshop $trPengeluaranCoffeeshop,
        DtPengeluaranCoffeeshop $dtPengeluaranCoffeeshop,
        array $payload
    ): array {
        return DB::transaction(function () use ($trPengeluaranCoffeeshop, $dtPengeluaranCoffeeshop, $payload) {
            $dtPengeluaranCoffeeshop->update($payload);
            $this->syncTotalPengeluaran($trPengeluaranCoffeeshop);

            return [
                'detail' => $dtPengeluaranCoffeeshop->fresh()->load('transaksiPengeluaran'),
                'transaksi' => $this->loadPengeluaran($trPengeluaranCoffeeshop->fresh()),
            ];
        });
    }

    public function destroyDetail(
        TrPengeluaranCoffeeshop $trPengeluaranCoffeeshop,
        DtPengeluaranCoffeeshop $dtPengeluaranCoffeeshop
    ): TrPengeluaranCoffeeshop {
        return DB::transaction(function () use ($trPengeluaranCoffeeshop, $dtPengeluaranCoffeeshop) {
            $dtPengeluaranCoffeeshop->delete();
            $this->syncTotalPengeluaran($trPengeluaranCoffeeshop);

            return $this->loadPengeluaran($trPengeluaranCoffeeshop->fresh());
        });
    }

    public function detailMilikTransaksi(
        TrPengeluaranCoffeeshop $trPengeluaranCoffeeshop,
        DtPengeluaranCoffeeshop $dtPengeluaranCoffeeshop
    ): bool {
        return (int) $dtPengeluaranCoffeeshop->ID_TR_PENGELUARAN === (int) $trPengeluaranCoffeeshop->ID_TR_PENGELUARAN;
    }

    public function invalidDetailIds(TrPengeluaranCoffeeshop $trPengeluaranCoffeeshop, array $detailPayloads): array
    {
        $existingDetailIds = $trPengeluaranCoffeeshop->detailPengeluaran()
            ->pluck('ID_DT_PENGELUARAN')
            ->map(fn ($id) => (int) $id)
            ->all();

        return collect($detailPayloads)
            ->pluck('ID_DT_PENGELUARAN')
            ->filter(fn ($id) => $id !== null && $id !== '')
            ->map(fn ($id) => (int) $id)
            ->reject(fn (int $id): bool => in_array($id, $existingDetailIds, true))
            ->unique()
            ->values()
            ->all();
    }

    public function hasDuplicateDetailIds(array $detailPayloads): bool
    {
        $incomingIds = collect($detailPayloads)
            ->pluck('ID_DT_PENGELUARAN')
            ->filter(fn ($id) => $id !== null && $id !== '')
            ->map(fn ($id) => (int) $id)
            ->values();

        return $incomingIds->count() !== $incomingIds->unique()->count();
    }

    public function normalizePengeluaranPayload(array $payload, bool $includeDetailIds = false): array
    {
        $normalized = $payload;

        $this->copyFirstAvailable($normalized, $payload, 'TGL_TR_PENGELUARAN', [
            'TGL_TR_PENGELUARAN',
            'tgl_tr_pengeluaran',
            'tanggal_transaksi',
            'tanggal',
        ]);
        $this->copyFirstAvailable($normalized, $payload, 'TOTAL_PENGELUARAN', [
            'TOTAL_PENGELUARAN',
            'total_pengeluaran',
            'totalPengeluaran',
            'total',
        ]);
        $this->copyFirstAvailable($normalized, $payload, 'KET_PENGELUARAN', [
            'KET_PENGELUARAN',
            'ket_pengeluaran',
            'ketPengeluaran',
            'keterangan',
        ]);

        foreach (['DETAIL_PENGELUARAN', 'detail_pengeluaran', 'detailPengeluaran', 'details', 'detail'] as $detailKey) {
            if (! array_key_exists($detailKey, $payload)) {
                continue;
            }

            $details = is_array($payload[$detailKey]) ? $payload[$detailKey] : [];
            $normalized['DETAIL_PENGELUARAN'] = array_map(
                fn ($detail) => $this->normalizeDetailPayload(is_array($detail) ? $detail : [], $includeDetailIds),
                $details
            );
            break;
        }

        return $normalized;
    }

    public function normalizeDetailPayload(array $payload, bool $includeId = false): array
    {
        $normalized = $payload;

        if ($includeId) {
            $this->copyFirstAvailable($normalized, $payload, 'ID_DT_PENGELUARAN', [
                'ID_DT_PENGELUARAN',
                'id_dt_pengeluaran',
                'id_detail_pengeluaran',
                'detail_id',
                'id',
            ]);
        }

        $this->copyFirstAvailable($normalized, $payload, 'LINK_NOTA_PENGELUARAN', [
            'LINK_NOTA_PENGELUARAN',
            'link_nota_pengeluaran',
            'linkNotaPengeluaran',
            'link_nota',
            'linkNota',
        ]);
        $this->copyFirstAvailable($normalized, $payload, 'SUBTOTAL_PENGELUARAN', [
            'SUBTOTAL_PENGELUARAN',
            'subtotal_pengeluaran',
            'subtotalPengeluaran',
            'subtotal',
        ]);
        $this->copyFirstAvailable($normalized, $payload, 'DESKRIPSI_PENGELUARAN', [
            'DESKRIPSI_PENGELUARAN',
            'deskripsi_pengeluaran',
            'deskripsiPengeluaran',
            'deskripsi',
        ]);

        return $normalized;
    }

    protected function loadPengeluaran(TrPengeluaranCoffeeshop $trPengeluaranCoffeeshop): TrPengeluaranCoffeeshop
    {
        return $trPengeluaranCoffeeshop->load([
            'detailPengeluaran' => fn ($detailQuery) => $detailQuery->orderBy('ID_DT_PENGELUARAN'),
        ]);
    }

    protected function syncTotalPengeluaran(TrPengeluaranCoffeeshop $trPengeluaranCoffeeshop): void
    {
        $total = (float) $trPengeluaranCoffeeshop->detailPengeluaran()->sum('SUBTOTAL_PENGELUARAN');

        $trPengeluaranCoffeeshop->update([
            'TOTAL_PENGELUARAN' => $total,
        ]);
    }

    protected function syncDetailPengeluaran(TrPengeluaranCoffeeshop $trPengeluaranCoffeeshop, Collection $detailPayloads): void
    {
        $existingDetails = $trPengeluaranCoffeeshop->detailPengeluaran()
            ->get()
            ->keyBy(fn (DtPengeluaranCoffeeshop $detail) => (int) $detail->ID_DT_PENGELUARAN);

        $retainedIds = [];

        foreach ($detailPayloads as $detailPayload) {
            $detailId = $detailPayload['ID_DT_PENGELUARAN'] ?? null;
            $attributes = [
                'LINK_NOTA_PENGELUARAN' => $detailPayload['LINK_NOTA_PENGELUARAN'] ?? null,
                'SUBTOTAL_PENGELUARAN' => $detailPayload['SUBTOTAL_PENGELUARAN'],
                'DESKRIPSI_PENGELUARAN' => $detailPayload['DESKRIPSI_PENGELUARAN'],
            ];

            if ($detailId !== null && $detailId !== '') {
                $existingDetail = $existingDetails->get((int) $detailId);

                if ($existingDetail !== null) {
                    $existingDetail->update($attributes);
                    $retainedIds[] = (int) $existingDetail->ID_DT_PENGELUARAN;
                }

                continue;
            }

            $newDetail = $trPengeluaranCoffeeshop->detailPengeluaran()->create($attributes);
            $retainedIds[] = (int) $newDetail->ID_DT_PENGELUARAN;
        }

        $trPengeluaranCoffeeshop->detailPengeluaran()
            ->when(
                $retainedIds !== [],
                fn ($query) => $query->whereNotIn('ID_DT_PENGELUARAN', $retainedIds)
            )
            ->delete();
    }

    protected function copyFirstAvailable(array &$target, array $source, string $targetKey, array $candidateKeys): void
    {
        foreach ($candidateKeys as $candidateKey) {
            if (! array_key_exists($candidateKey, $source)) {
                continue;
            }

            $target[$targetKey] = $source[$candidateKey];

            return;
        }
    }
}
