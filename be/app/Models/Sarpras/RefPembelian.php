<?php

namespace App\Models\Sarpras;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class RefPembelian extends Model
{
    use HasFactory;

    public $timestamps = false;
    protected $table = 'ref_pembelian';
    protected $primaryKey = 'ID_REF_PEMBELIAN';

    protected $fillable = [
        'ID_REF_PEMBELIAN',
        'DESKRIPSI_PEMBELIAN',
        'KODE_COA',
    ];

    public function coa()
    {
        return $this->belongsTo(MstCoa::class, 'KODE_COA', 'KODE_COA');
    }

    public function pembelianInventaris()
    {
        return $this->hasMany(TrPembelianInventaris::class, 'ID_REF_PEMBELIAN', 'ID_REF_PEMBELIAN');
    }
}
