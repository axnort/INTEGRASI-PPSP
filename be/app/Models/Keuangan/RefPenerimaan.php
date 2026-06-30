<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class RefPenerimaan extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'ref_penerimaan';
    protected $primaryKey = 'ID_REF_PENERIMAAN';
    public $timestamps = false;

    protected $fillable = [
        'ID_REF_PENERIMAAN',
        'REF_ID_REF_PENERIMAAN',
        'DESKRIPSI_REF_PENERIMAAN',
    ];

    public function parent()
    {
        return $this->belongsTo(RefPenerimaan::class, 'REF_ID_REF_PENERIMAAN', 'ID_REF_PENERIMAAN');
    }

    public function children()
    {
        return $this->hasMany(RefPenerimaan::class, 'REF_ID_REF_PENERIMAAN', 'ID_REF_PENERIMAAN');
    }

    public function transaksiPenerimaans()
    {
        return $this->hasMany(TrPenerimaan::class, 'ID_REF_PENERIMAAN', 'ID_REF_PENERIMAAN');
    }
}
