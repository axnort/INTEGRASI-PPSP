<?php

namespace App\Models\Sarpras;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class MstRuang extends Model
{
    use HasFactory;

    public $timestamps = false;
    protected $table = 'mst_ruang';
    protected $primaryKey = 'ID_RUANG';

    public $incrementing = false;

    protected $fillable = [
        'ID_RUANG',
        'NAMA_RUANG',
        'LUAS',
        'KAPASITAS',
        'KONDISI_RUANGAN',
        'IS_DELETE',
    ];

    public function penempatanInventaris()
    {
        return $this->hasMany(TrPenempatanInventaris::class, 'ID_RUANG', 'ID_RUANG');
    }

    public function detailPeminjaman()
    {
        return $this->hasMany(DtPeminjamanInventaris::class, 'ID_RUANG', 'ID_RUANG');
    }
}
