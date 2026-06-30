<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Kelas extends Model
{
    use HasFactory;

    protected $table = 'mst_kelas';
    protected $primaryKey = 'ID_KELAS';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'ID_TINGKAT',
        'KODE_KELAS',
        'IS_DELETE',
        'KUOTA_KELAS',
        'NIP_KARYAWAN',
    ];

    public function tingkat()
    {
        return $this->belongsTo(Tingkat::class, 'ID_TINGKAT', 'ID_TINGKAT');
    }

    public function siswaKelas()
    {
        return $this->hasMany(SiswaKelas::class, 'ID_KELAS', 'ID_KELAS');
    }

    public function waliKelas()
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }
}
