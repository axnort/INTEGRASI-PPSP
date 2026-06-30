<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TahunAjaran extends Model
{
    use HasFactory;

    protected $table = 'ref_ta';
    protected $primaryKey = 'KODE_TA';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'TA',
        'SEMESTER',
        'IS_CURRENT',
    ];

    protected $casts = [
        'KODE_TA' => 'integer',
        'IS_CURRENT' => 'integer',
    ];

    protected function setTaAttribute($value): void
    {
        $this->attributes['TA'] = trim($value);
    }

    protected function setSemesterAttribute($value): void
    {
        $this->attributes['SEMESTER'] = ucwords(strtolower(trim($value)));
    }

    public function siswas()
    {
        return $this->hasMany(Siswa::class, 'KODE_TA', 'KODE_TA');
    }

    public function siswaKelas()
    {
        return $this->hasMany(SiswaKelas::class, 'KODE_TA', 'KODE_TA');
    }

    public function pendaftarans()
    {
        return $this->hasMany(Pendaftaran::class, 'KODE_TA', 'KODE_TA');
    }

    public function prestasiPelanggaranSiswas()
    {
        return $this->hasMany(PrestasiPelanggaranSiswa::class, 'KODE_TA', 'KODE_TA');
    }
}
