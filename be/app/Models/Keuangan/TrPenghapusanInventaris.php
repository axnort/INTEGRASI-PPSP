<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class TrPenghapusanInventaris extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'tr_penghapusan_inventaris';
    protected $primaryKey = 'ID_PENGHAPUSAN_INV';
    public $timestamps = false;

    protected $casts = [
        'TGL_PENGHAPUSAN_INV' => 'datetime',
        'TGL_PENJUALAN_INV' => 'datetime',
    ];

    protected $fillable = [
        'ID_PENGHAPUSAN_INV',
        'ID_INVENTARIS',
        'TGL_PENGHAPUSAN_INV',
        'KET_PENGHAPUSAN_INV',
        'NOMINAL_PENJUALAN',
        'TGL_PENJUALAN_INV',
        'NIP_VALIDATOR_PENGHAPUSAN',
    ];

    /**
     * Relasi ke MstInventaris.
     */
    public function inventaris()
    {
        return $this->belongsTo(MstInventaris::class, 'ID_INVENTARIS', 'ID_INVENTARIS');
    }
}
