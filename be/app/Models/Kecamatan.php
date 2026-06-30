<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Kecamatan extends Model
{
    use HasFactory;

    protected $table = 'ref_kecamatan';
    protected $primaryKey = 'ID_KECAMATAN';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'ID_KOTA_KAB',
        'NAMA_KEC',
    ];

    public function kotaKabupaten()
    {
        return $this->belongsTo(KotaKabupaten::class, 'ID_KOTA_KAB', 'ID_KOTA_KAB');
    }

    public function kelurahans()
    {
        return $this->hasMany(Kelurahan::class, 'ID_KECAMATAN', 'ID_KECAMATAN');
    }
}
