<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class InventarisBarangCoffeeshop extends Model
{
    use HasFactory;

    protected $table = 'inventaris_barang_coffeeshop';
    protected $primaryKey = 'ID_INVENTARIS_COFFEESHOP';
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'NAMA_BARANG_COFFEESHOP',
        'TGL_BELI_BARANG_COFFEESHOP',
        'HARGA_BARANG_COFFEESHOP',
        'JML_BARANG_COFFEESHOP',
        'STATUS_BARANG_COFFEESHOP',
    ];

    protected $casts = [
        'TGL_BELI_BARANG_COFFEESHOP' => 'date:Y-m-d',
        'HARGA_BARANG_COFFEESHOP' => 'float',
        'JML_BARANG_COFFEESHOP' => 'integer',
    ];


    public function logBarang()
    {
        return $this->hasMany(LogBarangCoffeeshop::class, 'ID_INVENTARIS_COFFEESHOP', 'ID_INVENTARIS_COFFEESHOP');
    }
}
