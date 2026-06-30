<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Table(name: 'cp_koleksi', key: 'ID_CP_KOLEKSI', keyType: 'integer', incrementing: false, timestamps: false)]
class CpKoleksi extends Model
{
    use HasFactory;

    protected $perPage = 10;

    protected $fillable = [
        'ID_CP_KOLEKSI',
        'ISBN',
        'ID_MST_LAPORAN',
        'STATUS_BUKU',
    ];

    protected function casts(): array
    {
        return [
            'ID_CP_KOLEKSI' => 'integer',
            'ID_MST_LAPORAN' => 'integer',
        ];
    }

    public function mstKoleksiBuku(): BelongsTo
    {
        return $this->belongsTo(MstKoleksiBuku::class, 'ISBN', 'ISBN');
    }

    public function mstKoleksiLaporan(): BelongsTo
    {
        return $this->belongsTo(MstKoleksiLaporan::class, 'ID_MST_LAPORAN', 'ID_MST_LAPORAN');
    }

    public function trPeminjaman(): HasMany
    {
        return $this->hasMany(TrPeminjaman::class, 'ID_CP_KOLEKSI', 'ID_CP_KOLEKSI');
    }

    public function trBooking(): HasMany
    {
        return $this->hasMany(TrBooking::class, 'ID_CP_KOLEKSI', 'ID_CP_KOLEKSI');
    }

    public function trPemusnahanBuku(): HasMany
    {
        return $this->hasMany(TrPemusnahanBuku::class, 'ID_CP_KOLEKSI', 'ID_CP_KOLEKSI');
    }
}
