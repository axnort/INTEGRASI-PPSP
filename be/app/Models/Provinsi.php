<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Provinsi extends Model
{
    use HasFactory;

    protected $table = 'ref_provinsi';
    protected $primaryKey = 'ID_PROVINSI';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'NAMA_PROV',
    ];

    public function kotaKabupatens()
    {
        return $this->hasMany(KotaKabupaten::class, 'ID_PROVINSI', 'ID_PROVINSI');
    }
}
