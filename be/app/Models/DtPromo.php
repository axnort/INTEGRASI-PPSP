<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DtPromo extends Model
{
    use HasFactory;

    protected $table = 'dt_promo';
    protected $primaryKey = 'ID_DT_PROMO';
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_PROMO',
        'ID_MENU_COFFEESHOP',
        'SUBTOTAL_PROMO',
        'LINK_GAMBAR_PROMO',
    ];

    protected $casts = [
        'SUBTOTAL_PROMO' => 'float',
        'LINK_GAMBAR_PROMO' => 'string',
    ];

    public function promo()
    {
        return $this->belongsTo(Promo::class, 'ID_PROMO', 'ID_PROMO');
    }

    public function menu()
    {
        return $this->belongsTo(MenuCoffeeshop::class, 'ID_MENU_COFFEESHOP', 'ID_MENU_COFFEESHOP')
            ->notDeleted();
    }
}
