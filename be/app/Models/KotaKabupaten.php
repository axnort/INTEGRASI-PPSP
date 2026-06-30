<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class KotaKabupaten extends Model
{
    use HasFactory;

    protected $table = 'ref_kota_kab';
    protected $primaryKey = 'ID_KOTA_KAB';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'ID_PROVINSI',
        'NAMA_KOTA_KAB',
    ];

    public function provinsi()
    {
        return $this->belongsTo(Provinsi::class, 'ID_PROVINSI', 'ID_PROVINSI');
    }

    public function kecamatans()
    {
        return $this->hasMany(Kecamatan::class, 'ID_KOTA_KAB', 'ID_KOTA_KAB');
    }
}
