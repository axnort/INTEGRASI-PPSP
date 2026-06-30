<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table(name: 'tr_peminjaman', key: 'ID_PEMINJAMAN', keyType: 'integer', incrementing: false, timestamps: false)]
class TrPeminjaman extends Model
{
    use HasFactory;

    public const NON_CIRCULATION_STATUSES = [
        'menunggu',
        'booking',
        'batal',
        'dibatalkan',
        'kadaluwarsa',
        'kadaluarsa',
        'defunct',
    ];

    protected $perPage = 10;

    protected $fillable = [
        'ID_PEMINJAMAN',
        'ID_SISWA_TETAP',
        'ID_CP_KOLEKSI',
        'NIP_KARYAWAN',
        'TGL_PINJAM',
        'TGL_HARUS_KEMBALI',
        'TGL_KEMBALI',
        'STATUS_PEMINJAMAN',
        'KONDISI_BUKU',
        'KETERANGAN_PEMINJAMAN',
        'DENDA_PEMINJAMAN',
    ];

    protected function casts(): array
    {
        return [
            'ID_PEMINJAMAN' => 'integer',
            'ID_SISWA_TETAP' => 'integer',
            'ID_CP_KOLEKSI' => 'integer',
            'TGL_PINJAM' => 'datetime',
            'TGL_HARUS_KEMBALI' => 'datetime',
            'TGL_KEMBALI' => 'datetime',
            'DENDA_PEMINJAMAN' => 'float',
        ];
    }

    public function mstSiswa(): BelongsTo
    {
        return $this->belongsTo(Siswa::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }

    public function cpKoleksi(): BelongsTo
    {
        return $this->belongsTo(CpKoleksi::class, 'ID_CP_KOLEKSI', 'ID_CP_KOLEKSI');
    }

    public function karyawan(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }

    public function scopeExcludeNonCirculation(Builder $query): Builder
    {
        $placeholders = implode(', ', array_fill(0, count(self::NON_CIRCULATION_STATUSES), '?'));

        return $query->where(function (Builder $statusQuery) use ($placeholders) {
            $statusQuery
                ->whereNull('STATUS_PEMINJAMAN')
                ->orWhereRaw(
                    "LOWER(TRIM(STATUS_PEMINJAMAN)) NOT IN ({$placeholders})",
                    self::NON_CIRCULATION_STATUSES
                );
        });
    }

    public function scopeActiveCirculation(Builder $query): Builder
    {
        return $query
            ->excludeNonCirculation()
            ->whereNull('TGL_KEMBALI');
    }
}
