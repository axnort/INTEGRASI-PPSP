<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Promo extends Model
{
    use HasFactory;

    protected $table = 'promo';
    protected $primaryKey = 'ID_PROMO';
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'NAMA_PROMO',
        'HARGA_PROMO',
        'STATUS_PROMO',
        'TGL_MULAI_PROMO',
        'TGL_SELESAI_PROMO',
        'LINK_GAMBAR_PROMO',
    ];

    protected $casts = [
        'HARGA_PROMO' => 'float',
        'TGL_MULAI_PROMO' => 'datetime',
        'TGL_SELESAI_PROMO' => 'datetime',
    ];


    public function detailPromo()
    {
        return $this->hasMany(DtPromo::class, 'ID_PROMO', 'ID_PROMO');
    }

    public function detailPenjualan()
    {
        return $this->hasMany(DtPenjualan::class, 'ID_PROMO', 'ID_PROMO');
    }
}
