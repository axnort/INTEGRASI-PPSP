<?php

namespace App\Services\Sarpras;

use App\Models\Sarpras\MstInventaris;
use Illuminate\Database\Eloquent\Builder;

class InventarisSyncService
{
    public function baseQuery(): Builder
    {
        return MstInventaris::query()->where('IS_DELETE', 0);
    }

    public function normalizeKondisi(?string $kondisi): string
    {
        $value = strtolower(trim((string) $kondisi));

        return match ($value) {
            'baik' => 'Baik',
            'rusak' => 'Rusak',
            'hilang' => 'Hilang',
            default => 'Baik',
        };
    }

    public function normalizeStatus(?string $status): ?string
    {
        if ($status === null) {
            return null;
        }

        $value = strtolower(trim(str_replace('_', ' ', $status)));

        return match ($value) {
            'tersedia' => 'Tersedia',
            'dipinjam' => 'Dipinjam',
            'dalam perbaikan' => 'Dalam Perbaikan',
            'menunggu konfirmasi' => 'Menunggu Konfirmasi',
            'dikonfirmasi' => 'Dikonfirmasi',
            'ditolak' => 'Ditolak',
            'dijual' => 'Dijual',
            'terjual' => 'Terjual',
            'hilang' => 'Hilang',
            default => null,
        };
    }

    public function statusFromKondisi(string $kondisi): string
    {
        return match ($this->normalizeKondisi($kondisi)) {
            'Baik' => 'Tersedia',
            'Rusak' => 'Dalam Perbaikan',
            'Hilang' => 'Hilang',
        };
    }

    public function updateKondisiDanStatus(int $inventarisId, string $kondisiAktual, ?string $statusOverride = null, array $extra = []): void
    {
        $kondisi = $this->normalizeKondisi($kondisiAktual);
        $status = $this->normalizeStatus($statusOverride) ?? $this->statusFromKondisi($kondisi);

        MstInventaris::where('ID_INVENTARIS', $inventarisId)->update(array_merge([
            'KONDISI_TERAKHIR_INV' => $kondisi,
            'STATUS_INV' => $status,
        ], $extra));
    }

    public function updateStatus(int $inventarisId, string $status, array $extra = []): void
    {
        $normalizedStatus = $this->normalizeStatus($status);

        if ($normalizedStatus === null) {
            return;
        }

        MstInventaris::where('ID_INVENTARIS', $inventarisId)->update(array_merge([
            'STATUS_INV' => $normalizedStatus,
        ], $extra));
    }

    public function linkLaporan(int $inventarisId, ?int $idLaporan): void
    {
        MstInventaris::where('ID_INVENTARIS', $inventarisId)->update([
            'ID_TR_LAPORAN' => $idLaporan,
        ]);
    }

    public function clearLaporanLinkByLaporan(int $idLaporan, ?int $excludeInventarisId = null): void
    {
        $query = MstInventaris::where('ID_TR_LAPORAN', $idLaporan);

        if ($excludeInventarisId !== null) {
            $query->where('ID_INVENTARIS', '!=', $excludeInventarisId);
        }

        $query->update(['ID_TR_LAPORAN' => null]);
    }

    public function updateByLaporanLink(int $idLaporan, ?string $kondisiAktual = null, ?string $statusOverride = null, array $extra = []): void
    {
        $payload = $extra;

        if ($kondisiAktual !== null) {
            $kondisi = $this->normalizeKondisi($kondisiAktual);
            $payload['KONDISI_TERAKHIR_INV'] = $kondisi;
            $payload['STATUS_INV'] = $this->normalizeStatus($statusOverride) ?? $this->statusFromKondisi($kondisi);
        } elseif ($statusOverride !== null) {
            $status = $this->normalizeStatus($statusOverride);
            if ($status !== null) {
                $payload['STATUS_INV'] = $status;
            }
        }

        if (empty($payload)) {
            return;
        }

        MstInventaris::where('ID_TR_LAPORAN', $idLaporan)->update($payload);
    }
}

