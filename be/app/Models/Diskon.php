<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Diskon extends Model
{
    use HasFactory;

    protected $table = 'diskon';
    protected $primaryKey = 'ID_DISKON';
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'NAMA_DISKON',
        'PERSEN_DISKON',
        'STATUS_DISKON',
        'TGL_MULAI_DISKON',
        'TGL_SELESAI_DISKON',
    ];

    protected $casts = [
        'PERSEN_DISKON' => 'float',
        'TGL_MULAI_DISKON' => 'datetime',
        'TGL_SELESAI_DISKON' => 'datetime',
    ];

    public function penjualan()
    {
        return $this->hasMany(TrPenjualanCoffeeshop::class, 'ID_DISKON', 'ID_DISKON');
    }
}
