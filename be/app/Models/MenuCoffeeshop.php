<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class MenuCoffeeshop extends Model
{
    use HasFactory;

    protected $table = 'menu_coffeeshop';
    protected $primaryKey = 'ID_MENU_COFFEESHOP';
    public $timestamps = false;
    protected $keyType = 'int';

    protected $fillable = [
        'NAMA_MENU_COFFEESHOP',
        'HARGA_JUAL_MENU',
        'HARGA_POKOK_MENU',
        'KATEGORI_MENU',
        'LINK_FOTO_MENU',
        'IS_DELETE',
    ];

    protected $casts = [
        'IS_DELETE' => 'boolean',
    ];

    public function getRouteKeyName()
    {
        return 'ID_MENU_COFFEESHOP';
    }

    public function stokMenu()
    {
        return $this->hasMany(StokMenu::class, 'ID_MENU_COFFEESHOP', 'ID_MENU_COFFEESHOP');
    }

    public function scopeNotDeleted(Builder $query): Builder
    {
        return $query->where(function (Builder $builder): void {
            $builder->whereNull('IS_DELETE')
                ->orWhere('IS_DELETE', false);
        });
    }

    public function resep()
    {
        return $this->hasMany(DtResep::class, 'ID_MENU_COFFEESHOP', 'ID_MENU_COFFEESHOP')
            ->notDeleted();
    }

    public function detailPromo()
    {
        return $this->hasMany(DtPromo::class, 'ID_MENU_COFFEESHOP', 'ID_MENU_COFFEESHOP');
    }

    public function keranjang()
    {
        return $this->hasMany(KeranjangCoffeeshop::class, 'ID_MENU_COFFEESHOP', 'ID_MENU_COFFEESHOP');
    }

    public function detailPenjualan()
    {
        return $this->hasMany(DtPenjualan::class, 'ID_MENU_COFFEESHOP', 'ID_MENU_COFFEESHOP');
    }
}
