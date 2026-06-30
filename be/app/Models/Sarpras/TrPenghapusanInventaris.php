<?php

namespace App\Models\Sarpras;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Karyawan as MstKaryawan;

class TrPenghapusanInventaris extends Model
{
    use HasFactory;

    public $timestamps = false;
    protected $table = 'tr_penghapusan_inventaris';
    protected $primaryKey = 'ID_PENGHAPUSAN_INV';

    protected $fillable = [
        'ID_PENGHAPUSAN_INV',
        'ID_INVENTARIS',
        'TGL_PENGHAPUSAN_INV',
        'KET_PENGHAPUSAN_INV',
        'NOMINAL_PENJUALAN',
        'TGL_PENJUALAN_INV',
        'NIP_VALIDATOR_PENGHAPUSAN',
    ];

    public function inventaris()
    {
        return $this->belongsTo(MstInventaris::class, 'ID_INVENTARIS', 'ID_INVENTARIS');
    }

    public function validator()
    {
        return $this->belongsTo(MstKaryawan::class, 'NIP_VALIDATOR_PENGHAPUSAN', 'NIP_KARYAWAN');
    }
}
