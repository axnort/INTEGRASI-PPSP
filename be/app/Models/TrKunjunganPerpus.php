<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table(name: 'tr_kunjungan_perpus', key: 'ID_KUNJUNGAN', keyType: 'integer', incrementing: false, timestamps: false)]
class TrKunjunganPerpus extends Model
{
    use HasFactory;

    protected $perPage = 10;

    protected $fillable = [
        'ID_KUNJUNGAN',
        'ID_SISWA_TETAP',
        'START_KUNJUNGAN',
        'END_KUNJUNGAN',
    ];

    protected function casts(): array
    {
        return [
            'ID_KUNJUNGAN' => 'integer',
            'ID_SISWA_TETAP' => 'integer',
            'START_KUNJUNGAN' => 'datetime',
            'END_KUNJUNGAN' => 'datetime',
        ];
    }

    public function mstSiswa(): BelongsTo
    {
        return $this->belongsTo(Siswa::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }
}
