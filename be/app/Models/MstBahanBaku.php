<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class MstBahanBaku extends Model
{
    use HasFactory;

    protected $table = 'mst_bahan_baku';
    protected $primaryKey = 'ID_BAHAN_BAKU';
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'NAMA_BAHAN',
        'KUANTITI_STOK_BAHAN',
        'HARGA_BELI',
        'SATUAN_BAHAN_BAKU',
        'IS_DELETE',
    ];

    protected $casts = [
        'IS_DELETE' => 'boolean',
    ];


    public function detailPembelian()
    {
        return $this->hasMany(DtPembelianBahanBaku::class, 'ID_BAHAN_BAKU', 'ID_BAHAN_BAKU');
    }

    public function resep()
    {
        return $this->hasMany(DtResep::class, 'ID_BAHAN_BAKU', 'ID_BAHAN_BAKU');
    }

    public function scopeNotDeleted(Builder $query): Builder
    {
        return $query->where(function (Builder $builder): void {
            $builder->whereNull('IS_DELETE')
                ->orWhere('IS_DELETE', false);
        });
    }
}
