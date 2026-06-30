<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class TrPengeluaranCoffeeshop extends Model
{
    use HasFactory;

    protected $table = 'tr_pengeluaran_coffeeshop';
    protected $primaryKey = 'ID_TR_PENGELUARAN';
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'TGL_TR_PENGELUARAN',
        'TOTAL_PENGELUARAN',
        'KET_PENGELUARAN',
    ];

    protected $casts = [
        'TGL_TR_PENGELUARAN' => 'date:Y-m-d',
        'TOTAL_PENGELUARAN' => 'float',
    ];

    public function detailPengeluaran()
    {
        return $this->hasMany(DtPengeluaranCoffeeshop::class, 'ID_TR_PENGELUARAN', 'ID_TR_PENGELUARAN');
    }
}
