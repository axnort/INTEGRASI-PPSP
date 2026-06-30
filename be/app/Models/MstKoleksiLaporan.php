<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Table(name: 'mst_koleksi_laporan', key: 'ID_MST_LAPORAN', keyType: 'integer', incrementing: false, timestamps: false)]
class MstKoleksiLaporan extends Model
{
    use HasFactory;

    protected $perPage = 10;

    protected $attributes = [
        'IS_DELETE' => false,
    ];

    protected $fillable = [
        'ID_MST_LAPORAN',
        'ID_PKL_SISWA',
        'IS_DELETE',
    ];

    protected function casts(): array
    {
        return [
            'ID_MST_LAPORAN' => 'integer',
            'ID_PKL_SISWA' => 'integer',
            'IS_DELETE' => 'boolean',
        ];
    }

    public function cpKoleksi(): HasMany
    {
        return $this->hasMany(CpKoleksi::class, 'ID_MST_LAPORAN', 'ID_MST_LAPORAN');
    }

    public function primaryCpKoleksi(): HasOne
    {
        return $this->hasOne(CpKoleksi::class, 'ID_MST_LAPORAN', 'ID_MST_LAPORAN')
            ->oldest('ID_CP_KOLEKSI');
    }

    public function pklSiswa(): BelongsTo
    {
        return $this->belongsTo(PklSiswa::class, 'ID_PKL_SISWA', 'ID_PKL_SISWA');
    }
}
