<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MstKelas extends Model
{
    protected $table = 'mst_kelas';
    protected $primaryKey = 'ID_KELAS';
    protected $keyType = 'int';
    public $incrementing = false;
    public $timestamps = false;

    protected $fillable = [
        'ID_KELAS',
        'ID_TINGKAT',
        'KODE_KELAS',
        'IS_DELETE',
        'KUOTA_KELAS',
    ];

    protected function casts(): array
    {
        return [
            'IS_DELETE' => 'boolean',
        ];
    }

    public function tingkat(): BelongsTo
    {
        return $this->belongsTo(MstTingkat::class, 'ID_TINGKAT', 'ID_TINGKAT');
    }

    public function siswaKelas(): HasMany
    {
        return $this->hasMany(SiswaKelas::class, 'ID_KELAS', 'ID_KELAS');
    }

    public function getJurusanLabelAttribute(): string
    {
        $kodeKelas = strtoupper(trim((string) ($this->KODE_KELAS ?? '')));

        if ($kodeKelas === '') {
            return '';
        }

        if (str_contains($kodeKelas, 'PH') || str_contains($kodeKelas, 'HTL')) {
            return 'Perhotelan';
        }

        if (str_contains($kodeKelas, 'KL') || str_contains($kodeKelas, 'TB')) {
            return 'Kuliner';
        }

        return 'Umum';
    }
}
