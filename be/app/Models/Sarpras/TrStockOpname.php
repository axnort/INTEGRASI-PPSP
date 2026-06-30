<?php

namespace App\Models\Sarpras;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class TrStockOpname extends Model
{
    use HasFactory;

    public $timestamps = false;
    protected $table = 'tr_stock_opname';
    protected $primaryKey = 'ID_STOCK_OPNAME';
    public $incrementing = false;
    protected $keyType = 'int';

    protected $fillable = [
        'ID_STOCK_OPNAME',
        'ID_INVENTARIS',
        'TGL_STOCK_OPNAME',
        'KONDISI_AKTUAL',
        'KONDISI_DI_SISTEM',
        'TINDAK_LANJUT',
    ];

    public function inventaris()
    {
        return $this->belongsTo(MstInventaris::class, 'ID_INVENTARIS', 'ID_INVENTARIS');
    }
}
