<?php

namespace App\Models\Sarpras;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class TrPembelianInventaris extends Model
{
    use HasFactory;

    public $timestamps = false;
    public $incrementing = false;
    protected $keyType = 'int';
    protected $table = 'tr_pembelian_inventaris';
    protected $primaryKey = 'ID_PEMBELIAN';

    protected $fillable = [
        'ID_PEMBELIAN',
        'ID_REF_PEMBELIAN',
        'LINK_NOTA_BELI_INV',
        'TGL_PESAN_INV',
        'TGL_DATANG_INV',
        'STATUS_PEMBELIAN',
    ];

    protected $appends = ['URL_NOTA_BELI_INV'];

    public function getURLNotaBeliInvAttribute()
    {
        return $this->LINK_NOTA_BELI_INV
            ? url('/api/sarpras/file/' . $this->LINK_NOTA_BELI_INV)
            : null;
    }

    public function refPembelian()
    {
        return $this->belongsTo(
            RefPembelian::class,
            'ID_REF_PEMBELIAN',
            'ID_REF_PEMBELIAN'
        );
    }

    public function inventaris()
    {
        return $this->hasMany(
            MstInventaris::class,
            'ID_PEMBELIAN',
            'ID_PEMBELIAN'
        );
    }
}
