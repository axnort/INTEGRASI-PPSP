<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table(name: 'tr_booking', key: 'ID_TR_BOOKING', keyType: 'integer', incrementing: false, timestamps: false)]
class TrBooking extends Model
{
    use HasFactory;

    protected $perPage = 10;

    protected $fillable = [
        'ID_TR_BOOKING',
        'ID_CP_KOLEKSI',
        'ID_SISWA_TETAP',
        'STATUS_BOOKING',
        'TGL_BOOKING',
        'WAKTU_AMBIL',
    ];

    protected function casts(): array
    {
        return [
            'ID_TR_BOOKING' => 'integer',
            'ID_CP_KOLEKSI' => 'integer',
            'ID_SISWA_TETAP' => 'integer',
            'TGL_BOOKING' => 'datetime',
            'WAKTU_AMBIL' => 'datetime',
        ];
    }

    public function cpKoleksi(): BelongsTo
    {
        return $this->belongsTo(CpKoleksi::class, 'ID_CP_KOLEKSI', 'ID_CP_KOLEKSI');
    }

    public function mstSiswa(): BelongsTo
    {
        return $this->belongsTo(Siswa::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }
}
