<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class RefMetodePembayaran extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'ref_metode_pembayaran';
    protected $primaryKey = 'ID_METODE_PEMBAYARAN';
    public $timestamps = false;

    protected $fillable = [
        'ID_METODE_PEMBAYARAN',
        'DESKRIPSI_METODE_PEMBAYARAN',
    ];

    public function trPembayarans()
    {
        return $this->hasMany(TrPembayaran::class, 'ID_METODE_PEMBAYARAN', 'ID_METODE_PEMBAYARAN');
    }
}
