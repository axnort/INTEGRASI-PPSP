<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class DtPengeluaranCoffeeshop extends Model
{
    use HasFactory;

    protected $table = 'dt_pengeluaran_coffeeshop';
    protected $primaryKey = 'ID_DT_PENGELUARAN';
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_TR_PENGELUARAN',
        'LINK_NOTA_PENGELUARAN',
        'SUBTOTAL_PENGELUARAN',
        'DESKRIPSI_PENGELUARAN',
    ];

    protected $casts = [
        'SUBTOTAL_PENGELUARAN' => 'float',
    ];

    public function transaksiPengeluaran()
    {
        return $this->belongsTo(TrPengeluaranCoffeeshop::class, 'ID_TR_PENGELUARAN', 'ID_TR_PENGELUARAN');
    }
}
