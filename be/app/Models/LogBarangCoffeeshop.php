<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LogBarangCoffeeshop extends Model
{
    use HasFactory;

    protected $table = 'log_barang_coffeeshop';
    protected $primaryKey = 'ID_LOG_BARANG_COFFEESHOP';
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_LOG_BARANG_COFFEESHOP',
        'ID_INVENTARIS_COFFEESHOP',
        'TGL_CEK_BARANG_COFFEESHOP',
        'KONDISI_BARANG_COFFEESHOP',
        'KET_BARANG_COFFEESHOP',
    ];

    protected $casts = [
        'TGL_CEK_BARANG_COFFEESHOP' => 'date:Y-m-d',
    ];

    public function inventarisBarang()
    {
        return $this->belongsTo(InventarisBarangCoffeeshop::class, 'ID_INVENTARIS_COFFEESHOP', 'ID_INVENTARIS_COFFEESHOP');
    }
}
