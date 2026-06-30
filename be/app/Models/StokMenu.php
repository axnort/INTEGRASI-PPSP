<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class StokMenu extends Model
{
    use HasFactory;

    protected $table = 'stok_menu';
    protected $primaryKey = 'ID_STOK_MENU';
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_MENU_COFFEESHOP',
        'TGL_STOK_MENU',
        'JML_STOK_MENU',
    ];

    public function menu()
    {
        return $this->belongsTo(MenuCoffeeshop::class, 'ID_MENU_COFFEESHOP', 'ID_MENU_COFFEESHOP');
    }
}
