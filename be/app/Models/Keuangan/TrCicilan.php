<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class TrCicilan extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'tr_cicilan';
    protected $primaryKey = 'ID_TR_CICILAN';
    public $incrementing = false;
    public $timestamps = false;

    protected $casts = [
        'TGL_CICILAN' => 'datetime',
    ];

    protected $fillable = [
        'ID_TR_CICILAN',
        'ID_PEMBAYARAN',
        'TGL_CICILAN',
        'JUMLAH_CICILAN',
        'CICILAN_KE',
    ];

    /**
     * Relasi ke TrPembayaran.
     */
    public function pembayaran()
    {
        return $this->belongsTo(TrPembayaran::class, 'ID_PEMBAYARAN', 'ID_PEMBAYARAN');
    }
}
