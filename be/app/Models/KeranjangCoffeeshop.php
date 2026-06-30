<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class KeranjangCoffeeshop extends Model
{
    use HasFactory;

    protected $table = 'keranjang_coffeeshop';
    protected $primaryKey = 'ID_KERANJANG';
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_MENU_COFFEESHOP',
        'JML_ITEM_KERANJANG',
        'SUBTOTAL_KERANJANG',
    ];

    protected $casts = [
        'JML_ITEM_KERANJANG' => 'integer',
        'SUBTOTAL_KERANJANG' => 'float',
    ];

    public function menu()
    {
        return $this->belongsTo(MenuCoffeeshop::class, 'ID_MENU_COFFEESHOP', 'ID_MENU_COFFEESHOP')
            ->notDeleted();
    }
}
