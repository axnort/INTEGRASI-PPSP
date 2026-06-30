<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DtPenjualan extends Model
{
    use HasFactory;

    protected $table = 'dt_penjualan';
    protected $primaryKey = 'ID_DT_PENJUALAN';
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_TR_PENJUALAN',
        'ID_MENU_COFFEESHOP',
        'ID_PROMO',
        'JML_ITEM_PENJUALAN',
        'SUBTOTAL_PENJUALAN',
        'DETAIL_STATUS',
    ];

    protected $casts = [
        'JML_ITEM_PENJUALAN' => 'integer',
        'SUBTOTAL_PENJUALAN' => 'float',
        'DETAIL_STATUS' => 'string',
    ];

    public function transaksiPenjualan()
    {
        return $this->belongsTo(TrPenjualanCoffeeshop::class, 'ID_TR_PENJUALAN', 'ID_TR_PENJUALAN');
    }

    public function menu()
    {
        return $this->belongsTo(MenuCoffeeshop::class, 'ID_MENU_COFFEESHOP', 'ID_MENU_COFFEESHOP')
            ->notDeleted();
    }

    public function promo()
    {
        return $this->belongsTo(Promo::class, 'ID_PROMO', 'ID_PROMO');
    }
}
