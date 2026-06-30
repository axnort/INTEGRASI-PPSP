<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PrestasiCalonSiswa extends Model
{
    use HasFactory;

    protected $table = 'prestasi_calon_siswa';
    protected $primaryKey = 'ID_PRESTASI_CALON';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'KODE_CALON',
        'JENIS_PRESTASI',
        'NAMA_PRESTASI',
    ];

    public function calonSiswa()
    {
        return $this->belongsTo(CalonSiswa::class, 'KODE_CALON', 'KODE_CALON');
    }
}
