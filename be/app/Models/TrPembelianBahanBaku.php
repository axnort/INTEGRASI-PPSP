<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;


class TrPembelianBahanBaku extends Model
{
    use HasFactory;

    protected $table = 'tr_pembelian_bahan_baku';
    protected $primaryKey = 'ID_TR_PEMBELIAN_BAHAN';
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_JADWAL_COFFEESHOP',
        'TGL_PEMBELIAN_BAHAN',
        'TOTAL_PEMBELIAN',
        'LINK_NOTA_PEMBELIAN',
    ];

    protected $casts = [
        'TGL_PEMBELIAN_BAHAN' => 'date:Y-m-d',
        'TOTAL_PEMBELIAN' => 'float',
    ];


    public function jadwalCoffeeshop()
    {
        return $this->belongsTo(JadwalCoffeeshop::class, 'ID_JADWAL_COFFEESHOP', 'ID_JADWAL_COFFEESHOP');
    }

    public function detailPembelian()
    {
        return $this->hasMany(DtPembelianBahanBaku::class, 'ID_TR_PEMBELIAN_BAHAN', 'ID_TR_PEMBELIAN_BAHAN');
    }
}
