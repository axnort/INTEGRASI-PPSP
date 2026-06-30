<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class DtResep extends Model
{
    use HasFactory;

    protected $table = 'dt_resep';
    protected $primaryKey = 'ID_DT_RESEP';
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_BAHAN_BAKU',
        'ID_MENU_COFFEESHOP',
        'KUANTITI_BAHAN_RESEP',
        'SATUAN_BAHAN_RESEP',
        'IS_DELETE',
    ];

    protected $casts = [
        'IS_DELETE' => 'boolean',
    ];

    public function bahanBaku()
    {
        return $this->belongsTo(MstBahanBaku::class, 'ID_BAHAN_BAKU', 'ID_BAHAN_BAKU');
    }

    public function scopeNotDeleted(Builder $query): Builder
    {
        return $query->where(function (Builder $builder): void {
            $builder->whereNull('IS_DELETE')
                ->orWhere('IS_DELETE', false);
        });
    }

    public function menu()
    {
        return $this->belongsTo(MenuCoffeeshop::class, 'ID_MENU_COFFEESHOP', 'ID_MENU_COFFEESHOP');
    }
}
